export enum Subject {
  Math = 'Math',
  Science = 'Science',
  ELA = 'English/Language Arts',
  SocialStudies = 'Social Studies',
  Art = 'Art',
  PE = 'PE',
  Music = 'Music',
}

export enum Grade {
  G3 = 3,
  G4 = 4,
  G5 = 5,
  G6 = 6,
  G7 = 7,
}

export enum ActivityType {
  Worksheet = 'Worksheet',
  GroupProject = 'Group project',
  HandsOnExperiment = 'Hands-on experiment',
  Game = 'Game',
  DiscussionQuestions = 'Discussion questions',
  CreativeAssignment = 'Creative assignment',
}

export enum Duration {
  Min15 = '15 min',
  Min30 = '30 min',
  Min45 = '45 min',
  Min60 = '60 min',
}

export interface FormData {
  subject: Subject;
  grade: Grade;
  topic: string;
  activityTypes: ActivityType[];
  duration: Duration;
}

export interface GeneratedActivity {
  subject: Subject;
  grade: Grade;
  topic: string;
  activityTypes: ActivityType[];
  duration: Duration;
  content: string; // The markdown content of the activity
}

export enum OverallVerdict {
  APPROVED = 'APPROVED',
  NEEDS_REVISION = 'NEEDS_REVISION',
  REJECTED = 'REJECTED',
}

export interface VerificationCategory {
  score: number;
  issues: string[];
  suggestions: string[];
}

export interface VerificationResult {
  content_accuracy: VerificationCategory;
  grade_appropriateness: VerificationCategory;
  topic_alignment: VerificationCategory;
  math_accuracy: VerificationCategory; // New category for math verification
  completeness: VerificationCategory;
  overall_verdict: OverallVerdict;
  summary: string;
}