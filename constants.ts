import { Subject, Grade, ActivityType, Duration } from './types';

export const SUBJECT_OPTIONS: Subject[] = [
  Subject.Math,
  Subject.Science,
  Subject.ELA,
  Subject.SocialStudies,
  Subject.Art,
  Subject.PE,
  Subject.Music,
];

export const GRADE_OPTIONS: Grade[] = [
  Grade.G3,
  Grade.G4,
  Grade.G5,
  Grade.G6,
  Grade.G7,
];

export const ACTIVITY_TYPE_OPTIONS: ActivityType[] = [
  ActivityType.Worksheet,
  ActivityType.GroupProject,
  ActivityType.HandsOnExperiment,
  ActivityType.Game,
  ActivityType.DiscussionQuestions,
  ActivityType.CreativeAssignment,
];

export const DURATION_OPTIONS: Duration[] = [
  Duration.Min15,
  Duration.Min30,
  Duration.Min45,
  Duration.Min60,
];