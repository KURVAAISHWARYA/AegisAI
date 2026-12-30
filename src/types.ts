export type IssueStatus = 'new' | 'needs_info' | 'investigating' | 'ready' | 'resolved';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface FollowUpQuestion {
  question: string;
  why: string;
  field: string;
}

export interface Hypothesis {
  hypothesis: string;
  supporting_evidence: string[];
  contradicting_evidence?: string[];
  missing_information?: string[];
  confidence: 'low' | 'medium' | 'high';
  confidence_explanation?: string;
  suggested_next_step?: string;
}

export interface PriorityAssessment {
  suggested: Priority;
  reason: string;
  could_change_if?: string[];
}

export interface SimilarComparison {
  id: string;
  title?: string;
  similarity?: number;
  shared_signs?: string[];
  differences?: string[];
  assessment?: string;
}

export interface ResearchResult {
  title: string;
  url: string;
  content?: string;
  relation?: string;
}

export interface IssueAnalysis {
  category?: string;
  summary?: string;
  vague?: boolean;
  missing_information?: string[];
  follow_up_questions?: FollowUpQuestion[];
  hypotheses?: Hypothesis[];
  priority?: PriorityAssessment;
  next_steps?: string[];
  user_reported?: string[];
  verified?: string[];
  search_queries?: string[];
}

export interface AnswerRecord {
  question: string;
  answer: string;
  field: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string | null;
  expected_behaviour: string | null;
  actual_behaviour: string | null;
  language: string | null;
  technology: string | null;
  version: string | null;
  os: string | null;
  error_message: string | null;
  steps_to_reproduce: string | null;
  logs: string | null;
  reporter_name: string | null;
  status: IssueStatus;
  priority: Priority | null;
  priority_reason: string | null;
  category: string | null;
  summary: string | null;
  analysis: InvestigationResult | null;
  analysis_mode: 'live' | 'demo' | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvestigationResult {
  analysis?: IssueAnalysis;
  research?: ResearchResult[];
  researchError?: string | null;
  comparisons?: SimilarComparison[];
  answers?: AnswerRecord[];
  error?: string | null;
  mode?: 'live' | 'demo';
  investigatedAt?: string;
}

export interface IssueInput {
  title: string;
  description: string;
  expected_behaviour: string;
  actual_behaviour: string;
  language: string;
  technology: string;
  version: string;
  os: string;
  error_message: string;
  steps_to_reproduce: string;
  logs: string;
  reporter_name: string;
}

export const emptyIssueInput: IssueInput = {
  title: '',
  description: '',
  expected_behaviour: '',
  actual_behaviour: '',
  language: '',
  technology: '',
  version: '',
  os: '',
  error_message: '',
  steps_to_reproduce: '',
  logs: '',
  reporter_name: '',
};
