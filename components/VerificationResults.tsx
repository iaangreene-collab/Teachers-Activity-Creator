import React from 'react';
import { VerificationResult, OverallVerdict, Subject } from '../types'; // Import Subject for conditional rendering
import { StarRating } from './StarRating';

interface VerificationResultsProps {
  result: VerificationResult;
}

const CategoryScore: React.FC<{ title: string; score: number; issues: string[]; suggestions: string[] }> = ({
  title,
  score,
  issues,
  suggestions,
}) => {
  const scoreColorClass = score >= 8 ? 'text-green-600' : score >= 5 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="mb-4 p-3 bg-white rounded-md shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800">{title}:</h3>
        <div className="flex items-center space-x-2">
          <span className={`text-xl font-bold ${scoreColorClass}`}>{score}/10</span>
          <StarRating score={score} totalStars={5} />
        </div>
      </div>
      {issues.length > 0 && (
        <div className="mb-2">
          <p className="font-medium text-red-700">Issues Found:</p>
          <ul className="list-disc list-inside text-sm text-gray-700">
            {issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      {suggestions.length > 0 && (
        <div>
          <p className="font-medium text-blue-700">Suggestions:</p>
          <ul className="list-disc list-inside text-sm text-gray-700">
            {suggestions.map((suggestion, index) => (
              <li key={index}>{suggestion}</li>
            ))}
          </ul>
        </div>
      )}
      {issues.length === 0 && suggestions.length === 0 && (
        <p className="text-sm text-gray-500 italic">No specific issues or suggestions.</p>
      )}
    </div>
  );
};

export const VerificationResults: React.FC<VerificationResultsProps> = ({ result }) => {
  let overallVerdictClass = 'text-gray-800';
  let overallVerdictText = 'Pending Review';

  switch (result.overall_verdict) {
    case OverallVerdict.APPROVED:
      overallVerdictClass = 'text-green-700 bg-green-50 border-green-200';
      overallVerdictText = 'APPROVED FOR USE';
      break;
    case OverallVerdict.NEEDS_REVISION:
      overallVerdictClass = 'text-yellow-700 bg-yellow-50 border-yellow-200';
      overallVerdictText = 'NEEDS REVISION';
      break;
    case OverallVerdict.REJECTED:
      overallVerdictClass = 'text-red-700 bg-red-50 border-red-200';
      overallVerdictText = 'REJECTED';
      break;
  }

  return (
    <div className="bg-blue-50 p-6 rounded-lg shadow-md border border-blue-200">
      <div className={`p-3 mb-4 text-center rounded-lg border-2 ${overallVerdictClass} font-extrabold text-xl`}>
        {overallVerdictText}
      </div>

      <p className="text-gray-700 text-center mb-5 italic">{result.summary}</p>

      <CategoryScore
        title="Content Accuracy"
        score={result.content_accuracy.score}
        issues={result.content_accuracy.issues}
        suggestions={result.content_accuracy.suggestions}
      />
      <CategoryScore
        title="Grade Appropriateness"
        score={result.grade_appropriateness.score}
        issues={result.grade_appropriateness.issues}
        suggestions={result.grade_appropriateness.suggestions}
      />
      <CategoryScore
        title="Topic Alignment"
        score={result.topic_alignment.score}
        issues={result.topic_alignment.issues}
        suggestions={result.topic_alignment.suggestions}
      />
      {(result as any).math_accuracy && ( // Cast to any because math_accuracy might not always be present based on subject
        <CategoryScore
          title="Mathematical Accuracy"
          score={(result as any).math_accuracy.score}
          issues={(result as any).math_accuracy.issues}
          suggestions={(result as any).math_accuracy.suggestions}
        />
      )}
      <CategoryScore
        title="Completeness"
        score={result.completeness.score}
        issues={result.completeness.issues}
        suggestions={result.completeness.suggestions}
      />
    </div>
  );
};