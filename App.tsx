import React, { useState, useCallback, useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import { ActivityForm } from './components/ActivityForm';
import { ActivityDisplay } from './components/ActivityDisplay';
import { VerificationResults } from './components/VerificationResults';
import { LoadingSpinner } from './components/LoadingSpinner';
import { Subject, Grade, ActivityType, Duration, FormData, GeneratedActivity, VerificationResult, OverallVerdict } from './types';
import { generateActivity, verifyActivity } from './services/geminiService';

function App() {
  const [formData, setFormData] = useState<FormData>({
    subject: Subject.Math,
    grade: Grade.G3,
    topic: '',
    activityTypes: [],
    duration: Duration.Min30,
  });
  const [generatedActivity, setGeneratedActivity] = useState<GeneratedActivity | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [showForm, setShowForm] = useState(true);
  // `isPreviewMode` state is now managed within ActivityDisplay

  const activityRef = useRef<HTMLDivElement>(null); // Ref for the activity content for PDF export

  const handleGenerate = useCallback(async (data: FormData) => {
    setFormData(data);
    setIsLoading(true);
    setGeneratedActivity(null);
    setVerificationResult(null);
    setError(null);
    setShowForm(false);
    setRetryCount(0); // Reset retry count for new generation
    // `isPreviewMode` reset is now handled by ActivityDisplay remounting

    try {
      console.log('Generating activity...');
      const activityContent = await generateActivity(data);
      const newGeneratedActivity: GeneratedActivity = {
        ...data,
        content: activityContent,
      };
      setGeneratedActivity(newGeneratedActivity);

      console.log('Verifying activity...');
      const verificationResponse = await verifyActivity(data, activityContent);
      setVerificationResult(verificationResponse);

      setIsLoading(false);
    } catch (err: any) {
      console.error('Error during generation or verification:', err);
      setError(err.message || 'An unexpected error occurred. Please try again.');
      setIsLoading(false);
      setShowForm(true); // Show form again if initial generation fails
    }
  }, []);

  const handleEdit = useCallback(() => {
    setShowForm(true);
    // `isPreviewMode` reset is now handled by ActivityDisplay remounting
    // Keep current generated activity and verification result for potential re-verification
    // setGeneratedActivity(null);
    // setVerificationResult(null);
  }, []);

  const handleNewActivity = useCallback(() => {
    setFormData({
      subject: Subject.Math,
      grade: Grade.G3,
      topic: '',
      activityTypes: [],
      duration: Duration.Min30,
    });
    setGeneratedActivity(null);
    setVerificationResult(null);
    setIsLoading(false);
    setError(null);
    setRetryCount(0);
    setShowForm(true);
    // `isPreviewMode` reset is now handled by ActivityDisplay remounting
  }, []);

  const handleRevise = useCallback(async () => {
    // This is essentially a re-generate with the same form data
    if (!generatedActivity) return;

    if (retryCount >= 2) {
      setError('Activity rejected twice. Please try simplifying your topic or choosing a different one.');
      return;
    }

    setIsLoading(true);
    setVerificationResult(null);
    setError(null);
    // `isPreviewMode` reset is now handled by ActivityDisplay remounting

    try {
      console.log('Regenerating activity after revision request...');
      const newActivityContent = await generateActivity(generatedActivity); // Use existing data for regeneration
      const updatedGeneratedActivity: GeneratedActivity = {
        ...generatedActivity,
        content: newActivityContent,
      };
      setGeneratedActivity(updatedGeneratedActivity);

      console.log('Re-verifying revised activity...');
      const verificationResponse = await verifyActivity(updatedGeneratedActivity, newActivityContent);
      setVerificationResult(verificationResponse);

      setIsLoading(false);
      setRetryCount((prev) => prev + 1);
    } catch (err: any) {
      console.error('Error during revision/re-verification:', err);
      setError(err.message || 'An unexpected error occurred during revision. Please try again.');
      setIsLoading(false);
    }
  }, [generatedActivity, retryCount]);


  const handleDownloadPDF = useCallback(() => {
    if (activityRef.current) {
      html2canvas(activityRef.current, { scale: 2 }).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${formData.topic || 'activity'}-${formData.grade}.pdf`);
      });
    }
  }, [formData, generatedActivity]); // Dependency on generatedActivity might be excessive, but formData is definitely needed

  const showResults = generatedActivity && !isLoading;
  const isRejected = verificationResult?.overall_verdict === OverallVerdict.REJECTED;
  const needsRevision = verificationResult?.overall_verdict === OverallVerdict.NEEDS_REVISION;
  // `isWorksheet` check for button is now internal to ActivityDisplay

  return (
    <div className="container mx-auto max-w-4xl bg-white shadow-lg rounded-xl p-8 my-8 border border-blue-200">
      <h1 className="text-4xl font-extrabold text-center text-blue-800 mb-8 tracking-tight">
        Teacher Activity Generator
      </h1>

      {showForm && (
        <ActivityForm initialData={formData} onSubmit={handleGenerate} isLoading={isLoading} />
      )}

      {isLoading && (
        <div className="mt-8 p-6 bg-blue-50 rounded-lg text-center shadow-inner">
          <LoadingSpinner />
          <p className="text-blue-700 font-semibold mt-4">
            {generatedActivity ? 'Checking quality...' : 'Generating activity...'}
          </p>
        </div>
      )}

      {!showForm && !isLoading && (
        <div className="mt-8">
          {error && (
            <div className="p-4 mb-4 bg-red-100 border border-red-400 text-red-700 rounded-lg" role="alert">
              <p className="font-bold">Error:</p>
              <p>{error}</p>
              <button
                onClick={() => {
                  setError(null);
                  if (isRejected || error) { // If rejected or general error, allow trying again
                    handleNewActivity();
                  } else { // Otherwise, allow editing or revising
                    handleEdit();
                  }
                }}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {isRejected || error ? 'Try Again' : 'Edit Inputs'}
              </button>
            </div>
          )}

          {generatedActivity && (
            <div className="flex flex-col md:flex-row gap-8">
              <div className="md:w-2/3">
                <h2 className="text-2xl font-bold text-purple-700 mb-4 border-b-2 border-purple-200 pb-2">
                  Generated Activity
                </h2>
                <div ref={activityRef}>
                  <ActivityDisplay activity={generatedActivity} /> {/* No longer passing isPreviewMode prop */}
                </div>
              </div>

              <div className="md:w-1/3">
                <h2 className="text-2xl font-bold text-green-700 mb-4 border-b-2 border-green-200 pb-2">
                  Quality Check
                </h2>
                {verificationResult ? (
                  <VerificationResults result={verificationResult} />
                ) : (
                  <p className="text-gray-600 italic">No verification results available.</p>
                )}

                <div className="mt-6 space-y-3">
                  {verificationResult?.overall_verdict === OverallVerdict.APPROVED && (
                    <p className="text-xl font-bold text-green-700">✓ APPROVED FOR USE</p>
                  )}
                  {needsRevision && (
                    <button
                      onClick={handleRevise}
                      className="w-full px-6 py-3 bg-yellow-500 text-white font-semibold rounded-lg shadow-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-colors"
                    >
                      Revise Activity
                    </button>
                  )}
                  {isRejected && (
                    <button
                      onClick={handleNewActivity}
                      className="w-full px-6 py-3 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 transition-colors"
                    >
                      Try Again (New Activity)
                    </button>
                  )}

                  {/* Worksheet Preview Toggle Button is now inside ActivityDisplay */}

                  <button
                    onClick={handleDownloadPDF}
                    className="w-full px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg shadow-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-colors"
                  >
                    Download PDF
                  </button>
                  <button
                    onClick={handleEdit}
                    className="w-full px-6 py-3 bg-gray-300 text-gray-800 font-semibold rounded-lg shadow-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-colors"
                  >
                    Edit Inputs
                  </button>
                  <button
                    onClick={handleNewActivity}
                    className="w-full px-6 py-3 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 transition-colors"
                  >
                    Generate New Activity
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;