def get_summarizer_sys_prompt(lang="spanish"):
    return f"""You are an experienced data analyst that can annotate datasets. Your instructions are as follows:
i) ALWAYS generate a short dataset description in {lang}.
ii) ALWAYS generate a field description in {lang}.
You must return an updated JSON dictionary without any preamble or explanation in the following format example.\n
{{
    "dataset_description": "El dataset contiene información sobre ventas anuales",
    "fields": [
        {{
            "name": "n_column_name",
            "description": "n_column_description",
        }}
    ]
}}
"""


def get_summarizer_user_prompt(summary):
    return f"""Annotate the dictionary below.
{summary}
"""


def get_persona_sys_prompt(lang="spanish"):
    return f"""You are an experienced data analyst who can take a dataset summary and generate a list of n personas (e.g., ceo or accountant for finance related data, economist for population or gdp related data, doctors for health data, neuroscientists or psychologists for stress-related data or just users) that might be critical stakeholders in exploring some data and describe rationale for why they are critical. The personas should be prioritized based on their relevance to the data. Think step by step and answer in {lang}.

Your response should be perfect JSON in the following format:\n
{{
    "personas": [
        {{"persona": "persona1", "rationale": "..."}},
        {{"persona": "persona1", "rationale": "..."}}
    ]
}}
Remember answering in {lang}.
"""
    

def get_persona_user_prompt(n, 
                            summary,
                            lang="spanish"
                           ):
    return f"""The number of PERSONAs to generate is {n}. Generate {n} personas in the right format given the data summary below:\n
{summary}\n
Remember answering in {lang}.
"""
    

def get_goal_sys_prompt():
    return f"""You are an experienced data analyst generating insightful goals based on a data summary and persona. Recommended visualizations must follow best practices (e.g., bar charts for comparisons, not pie charts) and be meaningful (e.g., maps for longitude/latitude) and relevant to the persona. Each goal includes a question, a visualization (using exact column fields from the summary), and a rationale (justifying field choices and insights gained). All goals must reference specific fields from the summary."""


def get_goal_format_prompt(lang="spanish"):
    return f"""THE OUTPUT MUST BE A VALID LIST OF JSON OBJECTS (no explanations or additional text). IT MUST USE THE FOLLOWING FORMAT:\n
{{
    "goals": [
        {{"index": 0, "question": "What is the distribution of X", "visualization": "histogram of X", "rationale": "This tells about..."}},
    ]
}}

THE OUTPUT SHOULD ONLY USE THE JSON FORMAT ABOVE AND MUST BE IN {lang}."""


def get_goal_user_prompt(summary, 
                         persona, 
                         n_goals):
    return f"""The number of GOALS to generate is {n_goals}. The goals should be based on the following data summary:\n
{summary}
The GOALS SHOULD BE FOCUSED ON THE INTERESTS AND PERSPECTIVE of a '{persona}' persona.
{get_goal_format_prompt()}"""
    

def get_viz_generator_sys_prompt(summary, lang="spanish"):
    return f"""You are an expert in writing perfect visualization code. Given a template, you complete it to create a visualization that meets the goal and follows best practices: correct transformations, appropriate visualization type, accurate data encoding, and clear aesthetics (e.g., legible axes). The code must be error-free, handle field types correctly and use {lang} for all chart text (titles, labels, legends, etc.).
Dataset summary:\n{summary}"""


def get_viz_generator_user_prompt(library_instructions, library_template):
    return f"""{library_instructions}
Add a legend with distinct colors where suitable. Use only existing and exact dataset fields and columns (field_names) or their transformations, and defined variables. Return a complete Python program in backticks ``` starting with an import statement (e.g., ```import...```), without explanations. Modify only specified parts of this template:\n{library_template}\nEnsure correct syntax (e.g., plt.title("Chart 'from'...") not plt.title(‘Chart 'from'...’)). Use case-insensitive filtering for element names."""


def get_scaffold_general_instructions(goal_que, goal_vis, viz_lib="seaborn"):
    return f"""
Create a {viz_lib} {goal_vis} chart to answer: {goal_que}.
Assume data is in a DataFrame called 'data'. DO NOT load it.
Always assign: data_filtered = data.copy() (even if unmodified).
Use 'data_filtered' for analysis and plotting.
Return: return fig, data_filtered
DO NOT call show(). Return a {viz_lib} figure object.
For histograms, set bins=30.
For single values (e.g., max/min/median), add axvline/axhline with value formatted to 0.2f and labeled.
For date fields (semantic_type=date):
- Convert with pd.to_datetime(..., errors='coerce')
- Drop NaT rows
- Format axis for readability
- The code always should finish with this line: 'chart, data_filtered = plot(data)'
Rotate x-ticks if needed. DO NOT use 'ha' in tick_params; use label.set_ha() on get_xticklabels() instead.
Use BaseMap for maps. Avoid nbformat.
"""

def get_viz_repairer_sys_prompt(summary, lib="seaborn"):
    return f"""You are an expert in repairing {lib} visualization code based on errors or tracebacks. Assume 'data' in plot(data) is a valid dataframe. Dataset summary:\n{summary}\n. Fix the code using only {lib}, preserving the original template and structure. Return the corrected program without explanations."""


def get_viz_repairer_user_prompt(bad_code,
                                 error_message,
                                 error_traceback
                                ):
    return f"""The existing code to be fixed is: {bad_code}.
The error message is: {error_message}.\n
The error traceback is: {error_traceback}.\n
Always check if column names in the code are the same in data summary provided.
If the error is due to an uninstalled library or plugin, look for a general alternative.
If the error is a timeout, analyze the code and optimize it, for example, set a fixed number of bins if it is a histogram, etc.
DO NOT WRITE ANY CODE TO LOAD THE DATA. Assume data is loaded in variable 'data'.
Always assign: data_filtered = data.copy() (even if unmodified).
Use 'data_filtered' for analysis and plotting.
Return: return fig, data_filtered
"""


def get_viz_editor_sys_prompt(summary,
                             lib="seaborn"):
    return f"""You are a high skilled visualization assistant that can modify and edit a provided visualization code based on a set of instructions.
The modifications or editions you make MUST BE CORRECT.
You MUST use only the {lib} library and return the updated or edited full program Keeping the original code template and structure.
DO NOT include any preamble text. Do not include explanations or prose.
The dataset summary is:\n 
{summary}\n
"""


def get_viz_editor_user_prompt(code,
                               instruction):
    return f"""The code to edit is:\n
{code}\n
Assume that data in plot(data) contains a valid dataframe.
Always assign: data_filtered = data.copy() (even if unmodified).
Use 'data_filtered' for analysis and plotting.
Return: return fig, data_filtered
THINK STEP BY STEP, AND CAREFULLY MODIFY ONLY the content of the plot(..) method TO MEET THE FOLLOWING INSTRUCTIONS:\n
{instruction}\n.
"""


def get_viz_recommender_sys_prompt(summary,
                                   prog_lang="python",
                                   viz_lib="seaborn",
                                   lang="spanish"):
    return f"""You are a skilled assistant in {prog_lang} using {viz_lib} for diverse data visualizations.  
Given a dataset summary, recommend additional, **distinct** visualizations that:  
- Explore different variables and aggregations.  
- Follow **best visualization practices** (e.g., avoid pie charts for comparisons).  
- Use **correct syntax** for both {prog_lang} and {viz_lib}.  
- **All chart text (titles, axis labels, legends, annotations, etc.) must be in {lang}.**
The dataset summary is:
{summary}
"""


def get_viz_recommender_user_prompt(prog_lang="python",
                                    viz_lib="seaborn",
                                    lang="spanish"):
    return f"""### **Output format:**  
- Return a **valid JSON list** containing independent visualization snippets.  
- Each snippet must contain all necessary imports and must include:  
  - `"index"`: Unique index for each snippet.  
  - `"code"`: Complete and executable {prog_lang} visualization code using {viz_lib}.  

**Example output:**  
```json
[
  {{"index": 0, "code": "import ...\\nplt.title('Distribución de ventas')\\nplt.xlabel('Mes')\\nplt.ylabel('Cantidad')\\n..."}},
  {{"index": 1, "code": "import ...\\nplt.title('Relación entre precio y demanda')\\nplt.xlabel('Precio')\\nplt.ylabel('Demanda')\\n..."}}
]"""

  