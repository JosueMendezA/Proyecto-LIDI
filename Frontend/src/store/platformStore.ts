import { create } from "zustand";
import { SummaryRow } from "@/components/platform/summarizer/Summarizer_table_columns";

export type Goal = {
  index: number;
  question: string;
  visualization: string;
  rationale: string;
};

export type GoalSelection = {
  question: string;
  visualization: string;
};

export type plotMetadataType = {
  plotPerson: string,
  plotGoal: GoalSelection,
  plotCode: string
}

export type PlotItem = {
  plotId: string;
  url: string;
  plotUpdatedAt: string;
  plotMetadata: plotMetadataType;
};

export type Profile = {
  persona: string;
  rationale: string;
};

export type AllThreadsByUser = {
  id: string;
  title: string;
  dataset_name: string;
  created_at: string;
  updated_at: string;
}


type PlatformState = {
  actual_user: string | null;
  selectedDataset: string | null;
  uploadedFile: File | null;
  selectedSummMethod: string | null;
  startSummary: boolean;
  summaryData: SummaryRow[] | null;
  thread_id: string | null;
  profile: string | null;
  goal: GoalSelection | null;
  plotUrls: PlotItem[];
  allThreads: AllThreadsByUser[];
  description: string | null;
  hide_header: boolean;
  profiles: Profile[];
  goals: Goal[];
  dataset_id: string | null;


  // actions
  setHideHeader: (value: boolean) => void;
  setProfiles: (profiles: Profile[]) => void;
  setGoals: (goals: Goal[]) => void;
  setActualUser: (user: string | null) => void;
  setDescription: (description: string | null) => void;
  setDataset: (dataset: string | null) => void;
  setFile: (file: File | null) => void;
  setSummMethod: (method: string | null) => void;
  setStartSummary: (value: boolean) => void;
  setSummaryData: (data: SummaryRow[] | null) => void;
  setThreadId: (id: string | null) => void;
  setProfile: (profile: string | null) => void;
  setGoal: (goal: GoalSelection | null) => void;
  setDatasetId: (id: string | null) => void;

  // for plots management
  setPlotUrls: (urls: PlotItem[]) => void;
  addPlot: (plot: PlotItem) => void;
  updatePlot: (plot: PlotItem) => void;
  removePlot: (plotId: string) => void;

  // set all threads for user
  setAllThreads: (threads: AllThreadsByUser[]) => void;
  updateThread: (thread: AllThreadsByUser) => void;
  addThread: (thread: AllThreadsByUser) => void;
  removeThread: (thread_id: string) => void;

  // update col description
  updateColSummaryDescription: (columnName: string, newDescription: string) => void;
};

export const usePlatformStore = create<PlatformState>((set) => ({
  actual_user: null,
  selectedDataset: null,
  uploadedFile: null,
  selectedSummMethod: "LLM",
  startSummary: false,
  summaryData: null,
  thread_id: null,
  profile: null,
  goal: null,
  plotUrls: [],
  allThreads: [],
  description: null,
  hide_header: false,
  profiles: [],
  goals: [],
  dataset_id: null,

  // general actions
  setHideHeader: (value) => set({ hide_header: value }),
  setDescription: (description) => set({ description }),
  setActualUser: (user) => set({ actual_user: user }),
  setDataset: (dataset) =>
    set({ selectedDataset: dataset, uploadedFile: null }),
  setFile: (file) => set({ uploadedFile: file, selectedDataset: null }),
  setSummMethod: (method) => set({ selectedSummMethod: method }),
  setStartSummary: (value) => set({ startSummary: value }),
  setSummaryData: (data) => set({ summaryData: data }),
  setThreadId: (id) => set({ thread_id: id }),
  setProfile: (profile) => set({ profile }),
  setGoal: (goal) => set({ goal }),
  setProfiles: (profiles) => set({ profiles }),
  setGoals: (goals) => set({ goals }),
  setDatasetId: (id) => set({ dataset_id: id }),

  // plots management
  setPlotUrls: (urls) => set({ plotUrls: urls }),
  addPlot: (plot) => set((state) => ({ plotUrls: [...state.plotUrls, plot] })),
  updatePlot: (plot) =>
    set((state) => ({
      plotUrls: state.plotUrls.map((p) =>
        p.plotId === plot.plotId ? plot : p
      ),
    })),
  removePlot: (plotId) =>
    set((state) => ({
      plotUrls: state.plotUrls.filter((p) => p.plotId !== plotId),
    })),

  // set all threads for user management
  setAllThreads: (threads) => set({ allThreads: threads }),
  updateThread: (thread) =>
    set((state) => ({
      allThreads: state.allThreads.map((t) =>
        t.id === thread.id ? thread : t
      ),
    })),
  addThread: (thread_id) =>
    set((state) => ({ allThreads: [...state.allThreads, thread_id] })),
  removeThread: (thread_id) =>
    set((state) => ({
      allThreads: state.allThreads.filter((t) => t.id !== thread_id),
    })),

  // update column descriptions
  updateColSummaryDescription: (columnName, newDescription) =>
    set((state) => ({
      summaryData: state.summaryData
        ? state.summaryData.map((item) =>
          item.columna === columnName
            ? { ...item, descripcion_columna: newDescription }
            : item
        )
        : state.summaryData,
    })),
}));
