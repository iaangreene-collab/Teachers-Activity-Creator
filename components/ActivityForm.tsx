import React, { useState, useCallback, useEffect } from 'react';
import { Subject, Grade, ActivityType, Duration, FormData } from '../types';
import { SUBJECT_OPTIONS, GRADE_OPTIONS, ACTIVITY_TYPE_OPTIONS, DURATION_OPTIONS } from '../constants';
import { LoadingSpinner } from './LoadingSpinner';

interface ActivityFormProps {
  initialData: FormData;
  onSubmit: (data: FormData) => void;
  isLoading: boolean;
}

export const ActivityForm: React.FC<ActivityFormProps> = ({ initialData, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState<FormData>(initialData);

  // Update form data if initialData prop changes (e.g., when editing an existing activity)
  useEffect(() => {
    setFormData(initialData);
  }, [initialData]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const handleGradeChange = useCallback((grade: Grade) => {
    setFormData((prev) => ({
      ...prev,
      grade: grade,
    }));
  }, []);

  const handleActivityTypeChange = useCallback((type: ActivityType) => {
    setFormData((prev) => {
      const currentTypes = prev.activityTypes;
      if (currentTypes.includes(type)) {
        return {
          ...prev,
          activityTypes: currentTypes.filter((t) => t !== type),
        };
      } else {
        return {
          ...prev,
          activityTypes: [...currentTypes, type],
        };
      }
    });
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return; // Prevent double submission
    onSubmit(formData);
  }, [formData, onSubmit, isLoading]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Subject Dropdown */}
      <div>
        <label htmlFor="subject" className="block text-gray-700 font-semibold mb-2">Subject:</label>
        <select
          id="subject"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-colors"
          required
        >
          {SUBJECT_OPTIONS.map((subject) => (
            <option key={subject} value={subject}>{subject}</option>
          ))}
        </select>
      </div>

      {/* Grade Level Selector */}
      <div>
        <label className="block text-gray-700 font-semibold mb-2">Grade Level:</label>
        <div className="flex flex-wrap gap-2">
          {GRADE_OPTIONS.map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => handleGradeChange(grade)}
              className={`px-4 py-2 rounded-full font-medium transition-colors
                ${formData.grade === grade
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-200 text-gray-700 hover:bg-blue-200'}
                focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              Grade {grade}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Text Field */}
      <div>
        <label htmlFor="topic" className="block text-gray-700 font-semibold mb-2">Topic:</label>
        <input
          type="text"
          id="topic"
          name="topic"
          value={formData.topic}
          onChange={handleChange}
          placeholder="e.g., 'fractions', 'photosynthesis', 'persuasive writing'"
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-colors"
          required
        />
      </div>

      {/* Activity Type Checkboxes */}
      <div>
        <label className="block text-gray-700 font-semibold mb-2">Activity Type:</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACTIVITY_TYPE_OPTIONS.map((type) => (
            <label key={type} className="flex items-center space-x-2 cursor-pointer p-3 bg-white rounded-md shadow-sm hover:bg-blue-50 transition-colors">
              <input
                type="checkbox"
                checked={formData.activityTypes.includes(type)}
                onChange={() => handleActivityTypeChange(type)}
                className="form-checkbox h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-gray-800">{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Duration Dropdown */}
      <div>
        <label htmlFor="duration" className="block text-gray-700 font-semibold mb-2">Duration:</label>
        <select
          id="duration"
          name="duration"
          value={formData.duration}
          onChange={handleChange}
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 transition-colors"
          required
        >
          {DURATION_OPTIONS.map((duration) => (
            <option key={duration} value={duration}>{duration}</option>
          ))}
        </select>
      </div>

      {/* Generate Activity Button */}
      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-3 px-6 rounded-md text-xl font-bold transition-all duration-300
          ${isLoading
            ? 'bg-blue-300 text-blue-100 cursor-not-allowed animate-pulse'
            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-300'}
        `}
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <LoadingSpinner size="sm" />
            <span className="ml-2">Generating...</span>
          </span>
        ) : (
          'Generate Activity'
        )}
      </button>
    </form>
  );
};