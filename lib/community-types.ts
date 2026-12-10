export const unavailable = "Suggestions and comments are temporarily unavailable.";

export const suggestionStatuses = ["under_review", "queued", "needs_prereqs"] as const;
export type SuggestionStatus = (typeof suggestionStatuses)[number];

export interface Suggestion {
  id: string;
  arxivId: string | null;
  title: string;
  text?: string;
  authors: string | null;
  abstractUrl: string | null;
  reason: string;
  status: SuggestionStatus;
  verified: boolean;
  votes: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaperComment {
  id: string;
  name: string;
  body: string;
  createdAt: string;
}
