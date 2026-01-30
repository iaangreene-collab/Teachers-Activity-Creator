import React, { useState } from 'react';
import { GeneratedActivity, ActivityType } from '../types';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm'; // A plugin to support GitHub Flavored Markdown
import rehypeRaw from 'rehype-raw'; // Plugin to parse raw HTML within Markdown
import remarkMath from 'remark-math'; // New import for math parsing
import rehypeKatex from 'rehype-katex'; // New import for math rendering

interface ActivityDisplayProps {
  activity: GeneratedActivity;
}

// Define common classes that apply to blanks for structure
const SHORT_BLANK_COMMON = 'inline-block w-40 min-w-[160px] align-bottom mx-2';
const LONG_BLANK_COMMON = 'block w-full mt-4 mb-2';

// Define the core styling for short answer blanks in default mode (interactive/editable feel)
const SHORT_BLANK_DEFAULT_STYLE = `
  ${SHORT_BLANK_COMMON}
  h-8 border-b-2 border-dashed border-gray-400 bg-gray-50
  hover:bg-gray-100 transition-colors duration-150 cursor-text
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
`;

// Define the core styling for short answer blanks in preview mode (printable document feel)
const SHORT_BLANK_PREVIEW_STYLE = `
  ${SHORT_BLANK_COMMON}
  h-10 border-b-2 border-solid border-blue-400 bg-blue-50 p-1
`;

// Define the core styling for long answer blanks in default mode
const LONG_BLANK_DEFAULT_STYLE = `
  ${LONG_BLANK_COMMON}
  h-24 border-b-2 border-dashed border-gray-400 bg-gray-50
  hover:bg-gray-100 transition-colors duration-150 cursor-text
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
`;

// Define the core styling for long answer blanks in preview mode
const LONG_BLANK_PREVIEW_STYLE = `
  ${LONG_BLANK_COMMON}
  h-32 border-2 border-solid border-blue-400 bg-blue-50 p-2 rounded-sm
`;

// Define the core styling for checkbox elements (the square itself) in default mode
const CHECKBOX_COMMON_STYLE = `
  inline-flex items-center justify-center w-4 h-4 border rounded-sm mr-2 flex-shrink-0 align-middle
`;

const CHECKBOX_DEFAULT_STYLE = `
  ${CHECKBOX_COMMON_STYLE} border-gray-500 bg-white
  hover:border-blue-600 cursor-pointer
`;

const CHECKBOX_CHECKED_DEFAULT_STYLE = `
  ${CHECKBOX_COMMON_STYLE} border-blue-600 bg-blue-600 text-white
  hover:border-blue-700 cursor-pointer
`;

// Define the core styling for checkbox elements in preview mode
const CHECKBOX_PREVIEW_STYLE = `
  ${CHECKBOX_COMMON_STYLE} w-5 h-5 border-2 border-gray-700 bg-white
`;

const CHECKBOX_CHECKED_PREVIEW_STYLE = `
  ${CHECKBOX_COMMON_STYLE} w-5 h-5 border-2 border-green-700 bg-green-100
`;

// Style for a visual page break in preview mode
const PAGE_BREAK_PREVIEW_STYLE = `
  h-8 border-t-4 border-dashed border-gray-300 my-10
  text-center text-gray-400 text-sm italic
  before:content-['---New_Page---'] before:block before:-mt-4 before:bg-white before:px-2
  print:break-before-page
`;

// Define base container style
const CONTAINER_BASE_STYLE = "bg-white p-6 rounded-lg shadow-md border border-gray-200 min-h-[300px] overflow-auto";
// Define additional styles for the container in worksheet preview mode
const CONTAINER_PREVIEW_STYLE = "border-4 border-blue-400 shadow-xl bg-blue-50 print:border-black print:shadow-none";


export const ActivityDisplay: React.FC<ActivityDisplayProps> = ({ activity }) => {
  const [isPreviewMode, setIsPreviewMode] = useState(false); // Internal state for preview mode
  const [showAnswerKey, setShowAnswerKey] = useState(false); // Internal state for answer key visibility

  const isWorksheet = activity.activityTypes.includes(ActivityType.Worksheet);

  const renderContent = (content: string, isAnswerSection: boolean = false) => {
    let processedContent = content;

    if (isWorksheet) {
      // Determine which style to apply based on preview mode
      const shortBlankClass = isPreviewMode ? SHORT_BLANK_PREVIEW_STYLE : SHORT_BLANK_DEFAULT_STYLE;
      const longBlankClass = isPreviewMode ? LONG_BLANK_PREVIEW_STYLE : LONG_BLANK_DEFAULT_STYLE;

      // Replace custom tokens with styled HTML for blanks
      // For answer key section, blanks should just show the answer text, not an editable blank.
      processedContent = processedContent
        .replace(/\[SHORT_ANSWER_BLANK\]/g, `<span class="${shortBlankClass.trim()}" aria-label="Short answer blank" contenteditable="${!isPreviewMode && !isAnswerSection}"></span>`)
        .replace(/\[LONG_ANSWER_BLANK\]/g, `<div class="${longBlankClass.trim()}" aria-label="Long answer blank" contenteditable="${!isPreviewMode && !isAnswerSection}"></div>`);

      // Handle checkbox replacements
      // Matches either `[ ]` or `[X]`
      processedContent = processedContent.replace(/\[([X ])\]/g, (match, p1) => {
        const isChecked = p1 === 'X';
        const checkboxClass = isPreviewMode
          ? (isChecked ? CHECKBOX_CHECKED_PREVIEW_STYLE : CHECKBOX_PREVIEW_STYLE)
          : (isChecked ? CHECKBOX_CHECKED_DEFAULT_STYLE : CHECKBOX_DEFAULT_STYLE);
        const checkmark = isChecked ? '✓' : ''; // Unicode checkmark
        const role = isAnswerSection ? 'img' : 'checkbox'; // Not interactive in answer key or preview
        const tabIndex = isAnswerSection || isPreviewMode ? '-1' : '0'; // Only interactive in default mode (not answer section)

        return `<span class="${checkboxClass.trim()}" aria-hidden="false" aria-checked="${isChecked}" role="${role}" tabindex="${tabIndex}">${checkmark}</span>&nbsp;`;
      });
    }

    // Base prose classes (for React Markdown)
    const baseProseClasses = `prose max-w-none prose-blue prose-lg
                   prose-headings:text-blue-800 prose-headings:font-extrabold
                   prose-strong:text-blue-700
                   prose-ul:list-disc prose-ol:list-decimal prose-li:marker:text-blue-600
                   prose-a:text-blue-600 hover:prose-a:underline
                   prose-p:mb-4 prose-li:my-2`;

    // Additional prose classes for preview mode (more vertical spacing for printable feel)
    // Applied only when in preview mode AND it's a worksheet
    const previewProseOverrides = `prose-p:mb-6 prose-li:my-3`;

    // Combine base and conditional preview classes for the Markdown container
    const finalProseClasses = `${baseProseClasses} ${isPreviewMode && isWorksheet ? previewProseOverrides : ''}`;


    return (
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]} // Added remarkMath
        // Use rehypeRaw if it's a worksheet to render custom HTML injected for blanks and checkboxes
        // Always include rehypeKatex for math rendering
        rehypePlugins={isWorksheet ? [rehypeRaw, rehypeKatex] : [rehypeKatex]} // Added rehypeKatex
        className={finalProseClasses}
      >
        {processedContent}
      </Markdown>
    );
  };

  const [contentBeforeAnswerKey, answerKeyRawContent] = activity.content.split('---ANSWER_KEY_START---');
  const [teacherFacingContent, studentWorksheetContent] = contentBeforeAnswerKey.split('---WORKSHEET_START---');

  const hasAnswerKey = isWorksheet && answerKeyRawContent !== undefined;
  const hasStudentWorksheetContent = isWorksheet && studentWorksheetContent !== undefined;


  // Conditional classes for the main container
  const containerClasses = `${CONTAINER_BASE_STYLE} ${isPreviewMode && isWorksheet ? CONTAINER_PREVIEW_STYLE : ''}`.trim();


  return (
    <div className={containerClasses}>
      {/* Control Buttons for Worksheet */}
      {isWorksheet && (
        <div className="mb-4 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => setIsPreviewMode(prev => !prev)}
            className={`px-6 py-2 font-semibold rounded-lg shadow-sm transition-colors
              ${isPreviewMode
                ? 'bg-purple-600 text-white hover:bg-purple-700 focus:ring-2 focus:ring-purple-400'
                : 'bg-indigo-500 text-white hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-400'}
            `}
            aria-pressed={isPreviewMode}
          >
            {isPreviewMode ? 'Exit Worksheet Preview' : 'Worksheet Preview'}
          </button>
          {hasAnswerKey && (
            <button
              onClick={() => setShowAnswerKey(prev => !prev)}
              className={`px-6 py-2 font-semibold rounded-lg shadow-sm transition-colors
                ${showAnswerKey
                  ? 'bg-green-600 text-white hover:bg-green-700 focus:ring-2 focus:ring-green-400'
                  : 'bg-gray-600 text-white hover:bg-gray-700 focus:ring-2 focus:ring-gray-400'}
              `}
              aria-pressed={showAnswerKey}
            >
              {showAnswerKey ? 'Hide Answer Key' : 'Show Answer Key'}
            </button>
          )}
        </div>
      )}

      {/* Teacher-facing Content (always rendered) */}
      {renderContent(teacherFacingContent)}

      {/* Page Break and Student Worksheet Content */}
      {hasStudentWorksheetContent && (
        <>
          {isPreviewMode && ( // Only show page break in preview mode for worksheets
            <div className={PAGE_BREAK_PREVIEW_STYLE} aria-hidden="true"></div>
          )}
          {renderContent(studentWorksheetContent)}
        </>
      )}

      {/* Answer Key Section */}
      {hasAnswerKey && (showAnswerKey || isPreviewMode) && (
        <>
          {/* Visual page break for print/preview mode */}
          {isPreviewMode && (
            <div className={PAGE_BREAK_PREVIEW_STYLE} aria-hidden="true"></div>
          )}
          {renderContent(answerKeyRawContent, true)}
        </>
      )}
    </div>
  );
};