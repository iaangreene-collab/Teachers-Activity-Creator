import { GoogleGenAI, Type } from "@google/genai";
import { FormData, GeneratedActivity, VerificationResult, Subject, Grade, ActivityType, Duration, OverallVerdict } from '../types';

// Ensure API_KEY is available as an environment variable
if (!process.env.API_KEY) {
  console.warn('API_KEY environment variable is not set. Gemini API calls may fail.');
}

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const ACTIVITY_GENERATOR_MODEL = 'gemini-3-flash-preview';
const VERIFIER_MODEL = 'gemini-3-flash-preview';

export async function generateActivity(data: FormData): Promise<string> {
  const { subject, grade, topic, activityTypes, duration } = data;

  const activityTypeString = activityTypes.length > 0 ? activityTypes.join(', ') : 'any suitable type';

  const worksheetFormattingGuide = activityTypes.includes(ActivityType.Worksheet)
    ? `
***WORKSHEET FORMATTING GUIDE (STRICTLY ADHERE TO THESE INSTRUCTIONS)***
When creating questions that require student responses for a worksheet, you MUST use the following specific Markdown tokens and formatting. These tokens will be rendered as interactive elements for the students. Ensure all questions are clearly phrased and directly relevant to the topic.

- **Short Answer Questions (Single Line Response):**
  *   Include the token \`[SHORT_ANSWER_BLANK]\` EXACTLY as written, directly after the question or within the sentence where a concise answer is expected.
  *Example:* "What is the capital of France? [SHORT_ANSWER_BLANK]"

- **Long Answer Questions (Multi-Line Response):**
  *   Include the token \`[LONG_ANSWER_BLANK]\` EXACTLY as written, typically at the end of the question or in a designated answer section for detailed responses.
  *Example:* "Explain the process of photosynthesis in your own words. [LONG_ANSWER_BLANK]"

- **Multiple Choice Questions (Single Select - Choose ONE option):**
  *   Format each option as a Markdown list item, starting with a dash \`-\`.
  *   Immediately after the dash, place the empty checkbox token \`[ ] \` (note the space after the brackets).
  *   Follow with the option text.
  *Example:*
  "Which of these is a primary color?
  - [ ] Green
  - [ ] Red
  - [ ] Purple"

- **Multiple Select Questions (Check ALL that apply - Choose multiple options):**
  *   Format each option as a Markdown list item, starting with a dash \`-\`.
  *   Immediately after the dash, place the empty checkbox token \`[ ] \`.
  *   Follow with the option text.
  *Example:*
  "Which of these are mammals? (Select all that apply)
  - [ ] Dog
  - [ ] Fish
  - [ ] Cat"

For worksheets, before the "Student Instructions" or "Wrap-up" section (whichever comes first), you MUST insert the delimiter \`---WORKSHEET_START---\` on a new line.

***ANSWER KEY FORMATTING GUIDE (STRICTLY ADHERE TO THESE INSTRUCTIONS FOR WORKSHEETS)***
If a Worksheet is generated, you MUST include an Answer Key section at the very end of the activity.
This section MUST start with the delimiter \`---ANSWER_KEY_START---\` on a new line, followed by the heading \`## Answer Key\`.

For each question from the worksheet, provide the correct answer(s) using the following formats:
- **Short Answer Questions:** Provide a concise example answer.
  *Example:* "What is the capital of France? Paris"
- **Long Answer Questions:** Provide a sample detailed answer.
  *Example:* "Explain the process of photosynthesis in your own words. Photosynthesis is the process..."
- **Multiple Choice / Multiple Select Questions:** For each option, mark the correct choice(s) with \`[X]\` and incorrect choices with \`[ ]\`.
  *Example (Multiple Choice):*
  "Which of these is a primary color?
  - [ ] Green
  - [X] Red
  - [ ] Purple"
  *Example (Multiple Select):*
  "Which of these are mammals? (Select all that apply)
  - [X] Dog
  - [ ] Fish
  - [X] Cat"
`
    : '';

  const prompt = `You are an experienced elementary/middle school teacher creating an engaging activity.

***GENERAL FORMATTING GUIDANCE***
- Use standard Markdown for all text.
- For mathematical expressions:
  - Use single dollar signs for inline math (e.g., "$E = mc^2$").
  - Use double dollar signs for block math (e.g., "$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$").

Create a complete lesson activity with:
- Clear learning objectives (2-3 specific goals)
- Step-by-step instructions for the teacher
- Materials needed list
- Student instructions (simple, clear language)
- Differentiation suggestions (for advanced and struggling students)
- Assessment ideas (how to check understanding)

Subject: ${subject}
Grade: ${grade}
Topic: ${topic}
Activity Type: ${activityTypeString}
Duration: ${duration}
${worksheetFormattingGuide}

Make it engaging, age-appropriate, and aligned with grade-level standards. Include specific examples and avoid vague instructions.
Please format the output in Markdown.`;

  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: ACTIVITY_GENERATOR_MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        temperature: 0.8,
        topP: 0.95,
        topK: 64,
        maxOutputTokens: 4096, // Increased token limit for more detailed activities
        thinkingConfig: { thinkingBudget: 2048 }, // Enable thinking for better quality with increased budget
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error('Failed to generate activity content. Empty response from AI.');
    }
    return text;

  } catch (error: any) {
    console.error('Gemini Activity Generation Error:', error);
    throw new Error(`Failed to generate activity: ${error.message || 'Unknown error'}`);
  }
}

export async function verifyActivity(formData: FormData, activityContent: string): Promise<VerificationResult> {
  const { subject, grade, topic } = formData;

  const mathAccuracyPrompt = (subject === Subject.Math || subject === Subject.Science)
    ? `
4.  **Mathematical Accuracy** (0-10 score)
    -   Are all calculations, equations, and numerical values correct?
    -   Is mathematical notation used properly (e.g., fractions, exponents, variables)?
    -   Are solutions accurate and step-by-step reasoning sound?`
    : '';

  const verificationSchemaMathAccuracy = (subject === Subject.Math || subject === Subject.Science)
    ? {
        math_accuracy: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: 'Score from 0-10 for mathematical accuracy.' },
            issues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific issues found related to math.' },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Suggestions for improving math accuracy.' },
          },
          required: ['score', 'issues', 'suggestions'],
        },
      }
    : {};

  const prompt = `You are a curriculum specialist reviewing this activity for accuracy and appropriateness.
Provide the response in JSON format according to the specified schema.

ACTIVITY TO REVIEW:
\`\`\`
${activityContent}
\`\`\`

CRITERIA TO CHECK:
Subject: ${subject}
Grade Level: ${grade}
Topic: ${topic}

Verify the following and provide a detailed report:

1.  **Content Accuracy** (0-10 score)
    -   Is the subject matter correct?
    -   Are there any factual errors?
    -   Is terminology used correctly?

2.  **Grade Appropriateness** (0-10 score)
    -   Matches cognitive level for this grade?
    -   Reading level appropriate?
    -   Task complexity suitable?

3.  **Topic Alignment** (0-10 score)
    -   Actually teaches the requested topic?
    -   Stays focused on the subject?
    -   Depth appropriate for grade level?
${mathAccuracyPrompt}
5.  **Completeness** (0-10 score)
    -   Has clear objectives?
    -   Instructions are detailed enough?
    -   Includes materials and assessment?

For each category, provide:
- Score (integer between 0 and 10)
- Specific issues found (list of strings, empty if none)
- Suggestions for improvement (list of strings, empty if none)

Overall Verdict: APPROVED / NEEDS_REVISION / REJECTED (use these exact strings for the verdict)
Summary: A concise overall summary.
`;

  const verificationSchema = {
    type: Type.OBJECT,
    properties: {
      content_accuracy: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Score from 0-10 for content accuracy.' },
          issues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific issues found.' },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Suggestions for improvement.' },
        },
        required: ['score', 'issues', 'suggestions'],
      },
      grade_appropriateness: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Score from 0-10 for grade appropriateness.' },
          issues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific issues found.' },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Suggestions for improvement.' },
        },
        required: ['score', 'issues', 'suggestions'],
      },
      topic_alignment: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Score from 0-10 for topic alignment.' },
          issues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific issues found.' },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Suggestions for improvement.' },
        },
        required: ['score', 'issues', 'suggestions'],
      },
      ...verificationSchemaMathAccuracy, // Conditionally add math_accuracy
      completeness: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: 'Score from 0-10 for completeness.' },
          issues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific issues found.' },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Suggestions for improvement.' },
        },
        required: ['score', 'issues', 'suggestions'],
      },
      overall_verdict: {
        type: Type.STRING,
        enum: [OverallVerdict.APPROVED, OverallVerdict.NEEDS_REVISION, OverallVerdict.REJECTED],
        description: 'Overall verdict for the activity.',
      },
      summary: { type: Type.STRING, description: 'A concise overall summary.' },
    },
    required: [
      'content_accuracy',
      'grade_appropriateness',
      'topic_alignment',
      ...(Object.keys(verificationSchemaMathAccuracy).length > 0 ? ['math_accuracy'] : []), // Conditionally require math_accuracy
      'completeness',
      'overall_verdict',
      'summary',
    ],
  };

  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: VERIFIER_MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: verificationSchema,
        temperature: 0.1, // Lower temperature for more consistent, factual verification
        topP: 0.9,
        topK: 40,
        maxOutputTokens: 2048, // Increased token limit for detailed JSON output
        thinkingConfig: { thinkingBudget: 512 }, // Enable thinking for better reasoning
      },
    });

    const jsonText = response.text;
    console.debug('Raw verification response text:', jsonText); // Added logging
    if (!jsonText) {
      throw new Error('Failed to verify activity. Empty JSON response from AI.');
    }

    const result: VerificationResult = JSON.parse(jsonText);

    // Basic validation to ensure the result matches the expected structure
    if (
      !result.overall_verdict ||
      ![OverallVerdict.APPROVED, OverallVerdict.NEEDS_REVISION, OverallVerdict.REJECTED].includes(result.overall_verdict) ||
      typeof result.content_accuracy.score === 'undefined' ||
      typeof result.completeness.score === 'undefined' // Added check for completeness score
    ) {
      throw new Error('Invalid verification response structure from AI.');
    }

    // If math accuracy was requested, ensure it's present in the result
    if ((subject === Subject.Math || subject === Subject.Science) && typeof result.math_accuracy?.score === 'undefined') {
      throw new Error('Mathematical accuracy results missing from AI response.');
    }


    return result;

  } catch (error: any) {
    console.error('Gemini Verification Error:', error);
    throw new Error(`Failed to verify activity: ${error.message || 'Unknown error'}. Please try again or adjust your topic.`);
  }
}