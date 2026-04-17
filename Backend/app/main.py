import json
import os
import shutil
from fastapi.responses import JSONResponse
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database.database import get_db
from app.core.database import schemas, crud, models
from app.core.database.security import get_current_active_user
from app.api.routes import demo_datasets
from app.services import summarize, persona, goal, vizgenerator, vizeditor
from openai import OpenAI
from datetime import datetime, timezone
from sqlalchemy import text
from psycopg2.extras import Json

# --- CONFIGURACIÓN INICIAL  ---

# Directorio de datos persistentes
PERSISTENT_DATA_DIR = os.path.abspath(settings.PERSISTENT_DATA_PATH)
USERS_DIR = os.path.join(PERSISTENT_DATA_DIR, "users")
os.makedirs(USERS_DIR, exist_ok=True)

# Montar el directorio estático para servir los plots
app = FastAPI(title="Visualización API")
app.mount(
    f"/static", StaticFiles(directory=PERSISTENT_DATA_DIR), name="persistent_data"
)

# Ruta de los datasets demo
app.include_router(demo_datasets.router, prefix="/api")

# Habilitamos CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cliente de OpenAI
client = OpenAI(base_url=settings.BASE_URL, api_key=settings.API_KEY)


def create_user_and_thread_dirs(user_id: str, thread_id: str) -> dict:
    """
    Crea la estructura de directorios persistente para un hilo específico de un usuario.
    Retorna un diccionario con las rutas clave.
    """
    user_dir = os.path.join(USERS_DIR, user_id)
    thread_dir = os.path.join(user_dir, "threads", thread_id)
    plots_dir = os.path.join(thread_dir, "plots")

    os.makedirs(plots_dir, exist_ok=True)

    return {
        "user_dir": user_dir,
        "thread_dir": thread_dir,
        "plots_dir": plots_dir,
    }


def create_dataset_dirs(user_id: str, dataset_id: str) -> dict:
    """
    Crea la estructura de directorios para un nuevo dataset.
    """
    user_dir = os.path.join(USERS_DIR, user_id)
    dataset_dir = os.path.join(user_dir, "datasets", dataset_id)

    os.makedirs(dataset_dir, exist_ok=True)
    return {"dataset_dir": dataset_dir}

# -- CODIGO AGREGADO POR JOSUE -----------------------------------------------------------------
def save_plot_version(db, visualization_id, action_type, plot_path, public_url, generated_code, persona, goal, gen_prompt, edit_prompt, repair_prompt):
    q = text("""
        SELECT COALESCE(MAX(version_number), 0)
        FROM plataforma_viz.visualization_versions
        WHERE visualization_id = :vid
    """)
    current_max = db.execute(q, {"vid": str(visualization_id)}).scalar() or 0
    next_version = int(current_max) + 1
    #--------CODIGO AGREGAGO JOSUE, PARA QUE NO APUNTE A LA MISMA VERSION, YA QUE ASI NO SE VA A PODER VER LOS GRAFICOS QUE CORRESPONDEN--
    
        # --- Versionado del archivo (para que el historial no se vea igual) ---
    versioned_plot_path = plot_path
    versioned_public_url = public_url

    try:
        base, ext = os.path.splitext(plot_path)
        versioned_plot_path = f"{base}_v{next_version}{ext}"

        if os.path.exists(plot_path):
            shutil.copy2(plot_path, versioned_plot_path)
            versioned_public_url = os.path.relpath(versioned_plot_path, PERSISTENT_DATA_DIR)
        else:
            print(f"[save_plot_version] WARNING: no existe plot_path: {plot_path}")

    except Exception as e:
        print(f"[save_plot_version] WARNING: no se pudo versionar archivo: {e}")
    #----------------------------------------------------------------------------------------------------
    ins = text("""
        INSERT INTO plataforma_viz.visualization_versions (
            visualization_id,
            version_number,
            action_type,
            plot_path,
            public_url,
            generated_code,
            persona,
            goal,
            gen_prompt,
            edit_prompt,
            repair_prompt
        )
        VALUES (
            :visualization_id,
            :version_number,
            :action_type,
            :plot_path,
            :public_url,
            :generated_code,
            :persona,
            :goal,
            :gen_prompt,
            :edit_prompt,
            :repair_prompt
        )
    """)
    goal_json = Json(goal) if goal is not None else None
    gen_prompt_json = Json(gen_prompt) if gen_prompt is not None else None
    edit_prompt_json = Json(edit_prompt) if edit_prompt is not None else None
    repair_prompt_json = Json(repair_prompt) if repair_prompt is not None else None
    db.execute(ins, {
        "visualization_id": str(visualization_id),
        "version_number": next_version,
        "action_type": action_type,
        "plot_path": versioned_plot_path,#APUNTA AL NUEVO ARCHIVO
        "public_url": versioned_public_url,#APUNTA PARA EL NUEVO ARCHIVO
        "generated_code": generated_code,
        "persona": persona,
        "goal": goal_json,
        "gen_prompt": gen_prompt_json,
        "edit_prompt": edit_prompt_json,
        "repair_prompt": repair_prompt_json,
    })
    db.commit()
#------------------------------------------------------------------------
# --- ENDPOINTS ---


# Endpoint inicial, inicia sesión o crea al usuario
@app.post("/start-thread", response_model=schemas.ThreadResponse)
async def start_new_thread(
    file: UploadFile = File(None),
    dataset_name: str = Form(None),
    summary_method: str = Form("default"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """
    Endpoint para crear un nuevo thread con un dataset.
    """
    is_demo_dataset = False
    raw_dataset_path = None
    original_filename = None

    try:
        # Creamos placeholder en la DB para obtener dataset_id
        dataset_db = crud.create_dataset_placeholder(db, user_id=current_user.id)
    except Exception as e:
        print("[start_new_thread] Error al crear dataset placeholder:", e)
        return JSONResponse(
            status_code=500, content={"detail": f"Error en el servidor al crear el dataset: {e}"}
        )

    # Manejo si el usuario sube un dataset o es dataset demo
    if file:
        original_filename = file.filename
        dataset_dirs = create_dataset_dirs(str(current_user.id), str(dataset_db.id))
        raw_dataset_path = os.path.join(dataset_dirs["dataset_dir"], original_filename)

        # Guardar archivo
        with open(raw_dataset_path, "wb") as f:
            f.write(await file.read())

    elif dataset_name:
        original_filename = dataset_name
        is_demo_dataset = True
        raw_dataset_path = os.path.join(demo_datasets.DEMO_DATASETS_DIR, original_filename)
        if not os.path.exists(raw_dataset_path):
            crud.delete_dataset(db, dataset_id=dataset_db.id)
            raise HTTPException(status_code=404, detail="Dataset demo no encontrado.")
    else:
        crud.delete_dataset(db, dataset_id=dataset_db.id)
        raise HTTPException(
            status_code=400, detail="No ha seleccionado o subido ningún dataset."
        )

    # Procesar resumen
    summary_results = summarize.run_summarize(
        is_demo_dataset=is_demo_dataset,
        raw_dataset_path=raw_dataset_path,
        output_dataset_dir=None if is_demo_dataset else dataset_dirs["dataset_dir"],
        file_name=original_filename,
        client=client,
        model=settings.MODEL_NAME,
        method=summary_method,
    )

    # Actualizar dataset con info final
    dataset_update_data = schemas.DatasetUpdate(
        original_name=original_filename,
        storage_path=summary_results["parquet_dataframe_path"],
        is_demo=is_demo_dataset,
        llm_description=json.dumps(summary_results["llm_desc"]),
        summary=summary_results,
    )
    crud.update_dataset(
        db=db, dataset_id=dataset_db.id, dataset_data=dataset_update_data
    )

    # Poblar tabla dataset_columns
    columns_data = [
        schemas.DatasetColumnCreate(
            column_name=col["columna"],
            dtype=col.get("tipo"),
            na_count=col.get("conteo_nulos"),
            non_na_count=col.get("non_na_count"),
            num_unique_values=col.get("num_valores_unicos"),
            min_value=col.get("min"),
            max_value=col.get("max"),
            mean_value=col.get("promedio"),
            std_value=col.get("desv_est"),
            samples=col.get("observaciones"),
            llm_description=col.get("descripcion_columna"),
            llm_semantic_type=col.get("semantic_type"),
        )
        for col in summary_results.get("df_enriched", [])
    ]

    crud.bulk_insert_dataset_columns(db, dataset_db.id, columns_data)

    # Crear Thread
    thread_title = f"Análisis de {original_filename}"
    thread_db = crud.create_thread(
        db, user_id=current_user.id, dataset_id=dataset_db.id, title=thread_title
    )

    # Crear carpeta consistente de plots para el thread
    create_user_and_thread_dirs(str(current_user.id), str(thread_db.id))

    return {
        "thread_id": str(thread_db.id),
        "thread_title": thread_title,
        "dataset_id": str(dataset_db.id),
        "summary": summary_results,
    }


# Endpoint que genera posibles personas interesadas
@app.post("/generate-personas")
async def generate_personas(
    request: schemas.PersonasRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Genera perfiles basados en el resumen de un dataset dentro de un hilo."""
    thread = crud.get_thread_by_id_for_user(
        db, thread_id=request.thread_id, user_id=current_user.id
    )
    if not thread:
        raise HTTPException(
            status_code=404, detail="Hilo no encontrado o no pertenece al usuario."
        )

    dataset_columns = crud.get_columns_by_dataset(db, thread.dataset_id)
    if not dataset_columns:
        raise HTTPException(
            status_code=500, detail="No se encontraron columnas para este dataset."
        )

    excluded_cols = [
        "id",
        "dataset_id",
        "non_na_count",
        "llm_semantic_type",
        "created_at",
    ]
    dataset_summary = [
        schemas.DatasetColumnResponse.from_orm(col).model_dump(
            exclude=set(excluded_cols)
        )
        for col in dataset_columns
    ]

    return persona.generate_personas(
        dataset_summary, settings.MODEL_NAME, client, request.num_profiles
    )


# Endpoint que genera posibles objetivos de visualización
@app.post("/generate-goals")
async def generate_goals(
    request: schemas.GoalsRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Genera objetivos de visualización para un perfil específico en un hilo."""
    thread = crud.get_thread_by_id_for_user(
        db, thread_id=request.thread_id, user_id=current_user.id
    )
    if not thread:
        raise HTTPException(
            status_code=404, detail="Hilo no encontrado o no pertenece al usuario."
        )

    # Guardar la persona seleccionada
    crud.update_thread(
        db, thread_id=thread.id, updates={"last_person": request.persona}
    )

    dataset_columns = crud.get_columns_by_dataset(db, thread.dataset_id)
    if not dataset_columns:
        raise HTTPException(
            status_code=500, detail="No se encontraron columnas para este dataset."
        )

    excluded_cols = [
        "id",
        "dataset_id",
        "non_na_count",
        "llm_semantic_type",
        "created_at",
    ]
    dataset_summary = [
        schemas.DatasetColumnResponse.from_orm(col).model_dump(
            exclude=set(excluded_cols)
        )
        for col in dataset_columns
    ]
    
    return goal.generate_goals(
        dataset_summary, settings.MODEL_NAME, client, request.persona, request.num_goals
    )


# Endpoint que genera visualizaciones
@app.post("/generate-plot")
async def generate_plot(
    request: schemas.PlotRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Genera una visualización, la guarda en disco y en la base de datos."""
    thread = crud.get_thread_by_id_for_user(
        db, thread_id=request.thread_id, user_id=current_user.id
    )
    if not thread:
        raise HTTPException(
            status_code=404, detail="Hilo no encontrado o no pertenece al usuario."
        )

    # Crear directorios persistentes para el hilo
    dirs = create_user_and_thread_dirs(str(current_user.id), str(thread.id))

    # Guardar el objetivo o goal seleccionado
    crud.update_thread(
        db, thread_id=thread.id, updates={
            "last_goal": request.goal.dict(),
            "last_person": request.profile
        }
    )

    # Crear una entrada de Visualización para obtener un ID
    viz_data = schemas.VisualizationCreate(
        thread_id=thread.id,
        persona=thread.last_person,
        goal=request.goal.dict(),
        edit_count=0,
        repair_count=0
    )


    viz_db = crud.create_visualization(db, viz_data=viz_data)

    # Preparar parámetros para generar el gráfico
    dataset_columns = crud.get_columns_by_dataset(db, thread.dataset_id)
    excluded_cols = [
        "id",
        "dataset_id",
        "non_na_count",
        "llm_semantic_type",
        "created_at",
    ]
    dataset_summary = [
        schemas.DatasetColumnResponse.from_orm(col).model_dump(
            exclude=set(excluded_cols)
        )
        for col in dataset_columns
    ]

    # Nombre del archivo de salida
    output_filename = f"{viz_db.id}.webp"

    # Llamar al generador de gráficos
    result = vizgenerator.generate_plot(
        summary=dataset_summary,
        model=settings.MODEL_NAME,
        client=client,
        goal=request.goal.dict(),
        library=request.library,
        dataframe_path=thread.dataset.storage_path,
        plots_dir=dirs["plots_dir"],
        plot_id=str(viz_db.id),
        is_demo=thread.dataset.is_demo,
    )

    if not result:
        crud.delete_visualization(db, visualization_id=viz_db.id)
        raise HTTPException(
            status_code=500, detail="Error en el servidor backend al generar la visualización."
        )

    # Guardar código y ruta en BD
    plot_path_on_disk = os.path.join(dirs["plots_dir"], output_filename)
    viz_update_data = schemas.VisualizationUpdate(
        generated_code=result["code"],
        plot_path=plot_path_on_disk,
        public_url=os.path.relpath(plot_path_on_disk, PERSISTENT_DATA_DIR),
        gen_prompt={"gen_prompt": result["gen_prompt"]}       
    )
    
    if result["repair_prompt"] != "-":
        # Copiar el historial actual
        existing_repair_prompts = (
            viz_db.repair_prompt.get("repair_prompts", [])
            if viz_db.repair_prompt else []
        )
        
        # Agrega el nuevo registro
        existing_repair_prompts.append(result["repair_prompt"])
        
        # Actualiza el objeto de actualización
        viz_update_data.repair_prompt = {"repair_prompts": existing_repair_prompts}
        viz_update_data.repair_count = (viz_db.repair_count or 0) + 1
        
    viz_db = crud.update_visualization(db, visualization_id=viz_db.id, viz_data=viz_update_data)
#------ codigo agregado por josue
    save_plot_version(
        db=db,
        visualization_id=viz_db.id,
        action_type="generate",
        plot_path=viz_db.plot_path,
        public_url=viz_db.public_url,
        generated_code=viz_db.generated_code,
        persona=viz_db.persona,
        goal=viz_db.goal,
        gen_prompt=viz_db.gen_prompt,
        edit_prompt=viz_db.edit_prompt,
        repair_prompt=viz_db.repair_prompt,
    )
    
    
    #----------------------------------------------
    return {
        "plotId": str(viz_db.id), 
        "url": viz_update_data.public_url, 
        "plotMetadata": {
            "plotPerson": viz_db.persona,
            "plotGoal": viz_db.goal,
            "plotCode": viz_db.generated_code
        }
    }


# Endpoint para editar una visualización
@app.post("/edit-plot")
async def edit_plot(
    request: schemas.EditPlotRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Edita una visualización existente basándose en una instrucción de texto."""

    viz_to_edit = crud.get_visualization_by_id(
        db, visualization_id=request.plot_id, user_id=current_user.id
    )
    if not viz_to_edit:
        raise HTTPException(
            status_code=404,
            detail="Visualización no encontrada o no tienes permiso para editarla.",
        )

    thread = viz_to_edit.thread
    dataset = thread.dataset

    # Crear directorios persistentes para el hilo
    dirs = create_user_and_thread_dirs(str(current_user.id), str(thread.id))

    dataset_columns = crud.get_columns_by_dataset(db, dataset.id)
    if not dataset_columns:
        raise HTTPException(
            status_code=500, detail="No se encontraron columnas para este dataset."
        )

    excluded_cols = [
        "id",
        "dataset_id",
        "non_na_count",
        "llm_semantic_type",
        "created_at",
    ]
    dataset_summary = [
        schemas.DatasetColumnResponse.from_orm(col).model_dump(
            exclude=set(excluded_cols)
        )
        for col in dataset_columns
    ]

    try:
        edit_result = vizeditor.edit_plot(
            summary=dataset_summary,
            model=settings.MODEL_NAME,
            client=client,
            goal=viz_to_edit.goal,
            library="seaborn",
            dataframe_path=dataset.storage_path,
            plots_dir=dirs["plots_dir"],
            code=viz_to_edit.generated_code,
            instruction=request.instruction,
            plot_id=request.plot_id,
            is_demo=dataset.is_demo,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    if not edit_result:
        raise HTTPException(status_code=500, detail="Error al editar la visualización.")

    # Actualizar la visualización en la BD
    dt = datetime.now(timezone.utc)
    dt_no_time_zone = dt.replace(tzinfo=None)
    viz_update_data = schemas.VisualizationUpdate(
        generated_code=edit_result["code"], 
        updated_at=dt_no_time_zone,
    )
    
    if edit_result["edit_prompt"] != "-":
            # Copiar el historial actual
            existing_edit_prompts = (
                viz_to_edit.edit_prompt.get("edit_prompts", [])
                if viz_to_edit.edit_prompt else []
            )
            # Agrega el nuevo registro
            existing_edit_prompts.append(edit_result["edit_prompt"])
            # Actualiza el objeto de actualización
            viz_update_data.edit_prompt = {"edit_prompts": existing_edit_prompts}
            viz_update_data.edit_count = (viz_to_edit.edit_count or 0) + 1
    
    if edit_result["repair_prompt"] != "-":
            # Copiar el historial actual
            existing_repair_prompts = (
                viz_to_edit.repair_prompt.get("repair_prompts", [])
                if viz_to_edit.repair_prompt else []
            )
            # Agrega el nuevo registro
            existing_repair_prompts.append(edit_result["repair_prompt"])
            # Actualiza el objeto de actualización
            viz_update_data.repair_prompt = {"repair_prompts": existing_repair_prompts}
            viz_update_data.repair_count = (viz_to_edit.repair_count or 0) + 1
    
    updated_viz = crud.update_visualization(
        db, visualization_id=viz_to_edit.id, viz_data=viz_update_data
    )
    action_type = "edit"
    if edit_result.get("repair_prompt") and edit_result["repair_prompt"] != "-":
        action_type = "repair"

    save_plot_version(
        db=db,
        visualization_id=updated_viz.id,
        action_type=action_type,
        plot_path=updated_viz.plot_path,
        public_url=updated_viz.public_url,
        generated_code=updated_viz.generated_code,
        persona=updated_viz.persona,
        goal=updated_viz.goal,
        gen_prompt=updated_viz.gen_prompt,
        edit_prompt=updated_viz.edit_prompt,
        repair_prompt=updated_viz.repair_prompt,
    )
    return {
        "plotId": str(updated_viz.id), 
        "url": updated_viz.public_url,
        "plotUpdatedAt": dt_no_time_zone,
        "plotMetadata": {
            "plotPerson": updated_viz.persona,
            "plotGoal": updated_viz.goal,
            "plotCode": updated_viz.generated_code
        }
    }


# Endpoint para eliminar una visualización
@app.post("/delete-plot")
async def delete_plot(
    request: schemas.DeletePlotRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """
    Elimina una visualización, incluyendo archivo físico y registro en BD.
    """
    viz_to_delete = crud.get_visualization_by_id(
        db, visualization_id=request.plot_id, user_id=current_user.id
    )
    if not viz_to_delete:
        raise HTTPException(
            status_code=404,
            detail="Visualización no encontrada o no tienes permiso para eliminarla.",
        )

    plot_path = viz_to_delete.plot_path
    if plot_path and os.path.exists(plot_path):
        try:
            os.remove(plot_path)
        except OSError as e:
            print(f"Error al eliminar archivo {plot_path}: {e}")

    crud.delete_visualization(db, visualization_id=viz_to_delete.id)

    return {
        "message": "Visualización eliminada correctamente",
        "deleted_plot_id": request.plot_id,
    }


# Endpoint para obtener todos los threads de un usuario
@app.get("/get-all-threads")
async def get_all_threads(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Devuelve todos los threads creados por un usuario"""
    threads = crud.get_all_threads_by_user_id(db, current_user.id)
        
    return [
        schemas.GetAllThreadResponse(
            id=t.id,
            title=t.title,
            dataset_name=t.dataset.original_name,
            created_at=t.created_at,
            updated_at=t.updated_at,
        )
        for t in threads
    ]

# Endpoint agregado por josue para el HISTORUIAL
# --- HISTORIAL DE VERSIONESS DEL GRAFICO ----
import uuid

@app.get("/get-plot-history")
async def get_plot_history(
    plot_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """
    Devuelve el historial de versiones de un grafico (visualization) por plot_id.
    """
    # Validar que el grafico pertenece al usuario (seguridad)
    vis = (
        db.query(models.Visualization)
        .join(models.Thread, models.Visualization.thread_id == models.Thread.id)
        .filter(models.Visualization.id == plot_id, models.Thread.user_id == current_user.id)
        .first()
    )
    if not vis:
        raise HTTPException(status_code=404, detail="Grafico no encontrado para este usuario")

    rows = db.execute(
        text("""
            SELECT version_number, action_type, created_at,
                   plot_path, public_url, generated_code,
                   persona, goal, gen_prompt, edit_prompt, repair_prompt
            FROM plataforma_viz.visualization_versions
            WHERE visualization_id = :vid
            ORDER BY version_number DESC
        """),
        {"vid": str(plot_id)}
    ).mappings().all()

    out = []
    for r in rows:
        out.append({
            "version_number": r["version_number"],
            "action_type": r["action_type"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
            "url": r["public_url"],
            "plot_metadata": {
                "plotPerson": r["persona"],
                "plotGoal": r["goal"],
                "plotCode": r["generated_code"],
                "gen_prompt": r["gen_prompt"],
                "edit_prompt": r["edit_prompt"],
                "repair_prompt": r["repair_prompt"],
                "public_url": r["public_url"],
            }
        })

    return out
# Endpoint para obtener un thread de un usuario por el id del thread
@app.post("/get-thread-by-id")
async def get_thread_by_id(
    request: schemas.GetThreadByIdRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Devuelve un thread creado por un usuario"""
    thread = crud.get_thread_by_id_for_user(
        db=db, thread_id=request.id, user_id=current_user.id
    )

    thread_dataset = crud.get_dataset_info(db=db, dataset_id=thread.dataset_id)
    
    thread_plots = crud.get_all_visualizations_by_thread_id(
        db=db, user_id=current_user.id, thread_id=request.id
    )

    plots_response = [
        {
            "plotId": str(p.id),
            "url": p.public_url,
            "plotUpdatedAt": p.updated_at.isoformat() if p.updated_at else None,
            "plotMetadata": {
                "plotPerson": p.persona,
                "plotGoal": p.goal,
                "plotCode": p.generated_code
        }
        }
        for p in thread_plots
    ]

    return {
        "thread_info": schemas.Thread(
            id=thread.id,
            user_id=current_user.id,
            dataset_id=thread.dataset_id,
            title=thread.title,
            created_at=thread.created_at,
            updated_at=thread.updated_at,
            last_person=thread.last_person,
            last_goal=thread.last_goal,
        ),
        "dataset_summary": thread_dataset.summary,
        "plots_info": plots_response,
    }


# Endpoint para eliminar un thread
@app.post("/delete-thread")
async def delete_thread(
    request: schemas.DeleteThreadRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """Elimina un thread completo, con sus visualizaciones y dataset"""

    thread = crud.get_thread_by_id_for_user(
        db, thread_id=request.thread_id, user_id=current_user.id
    )
    if not thread:
        raise HTTPException(
            status_code=404, detail="Thread no encontrado o no pertenece al usuario."
        )

    # Crear rutas consistentes
    dirs = create_user_and_thread_dirs(str(current_user.id), str(thread.id))

    # Borrar todos los archivos de plots físicamente
    for viz in thread.visualizations:
        if viz.plot_path and os.path.exists(viz.plot_path):
            try:
                os.remove(viz.plot_path)
            except OSError as e:
                print(f"[delete-thread] Error al eliminar archivo {viz.plot_path}: {e}")

    # Borrar carpeta completa del thread
    if os.path.exists(dirs["thread_dir"]):
        try:
            shutil.rmtree(dirs["thread_dir"])
        except OSError as e:
            print(
                f"[delete-thread] Error al eliminar carpeta {dirs['thread_dir']}: {e}"
            )

    # Borrar el thread y las visualizaciones en la BD
    crud.delete_thread(
        db, thread_id=thread.id
    ) 

    # Borrar carpeta y registro del dataset asociado con el thread
    dataset_dir = os.path.join(
        PERSISTENT_DATA_DIR,
        "users",
        str(current_user.id),
        "datasets",
        str(thread.dataset_id),
    )

    if os.path.exists(dataset_dir):
        shutil.rmtree(dataset_dir, ignore_errors=True)

    crud.delete_dataset(db, dataset_id=thread.dataset_id)

    return {
        "message": "Thread, todos sus plots y su dataset asociado han sido eliminados correctamente.",
        "thread_id": str(thread.id),
    }


# Endpoint para editar el título de un thread
@app.post("/edit-thread")
async def edit_thread(
    request: schemas.EditThreadRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    thread = crud.get_thread_by_id_for_user(
        db, thread_id=request.thread_id, user_id=current_user.id
    )
    if not thread:
        raise HTTPException(
            status_code=404, detail="Thread no encontrado o no pertenece al usuario."
        )
        
    dt = datetime.now(timezone.utc)
    dt_no_time_zone = dt.replace(tzinfo=None)
    updated_thread = crud.update_thread(
        db, thread_id=request.thread_id, updates={
            "title": request.new_title,
            "updated_at": dt_no_time_zone
        }
    )
        
    return {
        "id": updated_thread.id,
        "title": updated_thread.title,
        "dataset_name": updated_thread.dataset.original_name,
        "created_at": updated_thread.created_at,
        "updated_at": updated_thread.updated_at
    }
    
# Endpoint para editar la descripcion de una columna
@app.put("/edit-column-desc")
async def edit_column_description(
    request: schemas.EditColumnDescRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """
    Actualiza la descripción de una columna en dataset_columns y en el resumen del dataset.
    """
    # Obtener dataset y verificar que pertenece al usuario
    dataset = crud.get_dataset_info(db, dataset_id=request.dataset_id)
    if not dataset or dataset.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="No tienes permiso para modificar este dataset")

    # Obtener el nombre de la columna y nueva descripción
    column_name = request.column_name
    new_description = request.new_description

    # Actualizar en BD
    updated_col = crud.update_column_description(
        db=db,
        dataset_id=request.dataset_id,
        column_name=column_name,
        new_description=new_description
    )

    if not updated_col:
        raise HTTPException(status_code=404, detail="Columna no encontrada")

    return {
        "message": f"Descripción actualizada correctamente para '{column_name}'.",
        "updated_column": {
            "column_name": updated_col.column_name,
            "new_description": updated_col.llm_description,
        },
    }
    
# Endpoint para editar el resumen de un dataset generado por IA
@app.put("/edit-summ-desc")
async def edit_summ_description(
    request: schemas.EditSummDescRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user),
):
    """
    Actualiza el resumen de un dataset.
    """
    # Obtener dataset y verificar que pertenece al usuario
    dataset = crud.get_dataset_info(db, dataset_id=request.dataset_id)
    if not dataset or dataset.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="No tienes permiso para modificar este dataset")

    # Obtener la nueva descripción
    new_description = request.new_description

    # Actualizar en BD
    updated_df = crud.update_summary(
        db=db,
        dataset_id=request.dataset_id,
        new_description=new_description
    )

    if not updated_df:
        raise HTTPException(status_code=404, detail="Dataset no encontrado")

    return {
        "message": "Resumen actualizado correctamente.",
        "updated_summary": updated_df.summary
    }


