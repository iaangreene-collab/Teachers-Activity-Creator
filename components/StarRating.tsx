import React from 'react';

interface StarRatingProps {
  score: number;       // The score (e.g., 0-10)
  totalStars?: number; // Total number of stars to display (e.g., 5)
  maxScore?: number;   // Maximum possible score (e.g., 10)
}

export const StarRating: React.FC<StarRatingProps> = ({
  score,
  totalStars = 5,
  maxScore = 10,
}) => {
  const percentage = (score / maxScore) * 100;
  const filledStars = (percentage / 100) * totalStars;

  return (
    <div className="flex items-center space-x-1">
      {[...Array(totalStars)].map((_, index) => {
        const starNumber = index + 1;
        const isFilled = starNumber <= filledStars;
        const isPartial = starNumber - 1 < filledStars && starNumber > filledStars;

        let starFill = '0%';
        if (isFilled) {
          starFill = '100%';
        } else if (isPartial) {
          starFill = `${(filledStars - (starNumber - 1)) * 100}%`;
        }

        return (
          <div key={index} className="relative w-5 h-5 overflow-hidden">
            {/* Outline Star (empty) */}
            <svg
              className="absolute top-0 left-0 w-full h-full text-gray-300"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 .587l3.668 7.425 8.135 1.181-5.875 5.733 1.389 8.106L12 18.232l-7.222 3.793 1.389-8.106-5.875-5.733 8.135-1.181L12 .587z"/>
            </svg>

            {/* Filled Star (overlay) */}
            <div
              className="absolute top-0 left-0 h-full overflow-hidden"
              style={{ width: starFill }}
            >
              <svg
                className="w-full h-full text-yellow-400"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 .587l3.668 7.425 8.135 1.181-5.875 5.733 1.389 8.106L12 18.232l-7.222 3.793 1.389-8.106-5.875-5.733 8.135-1.181L12 .587z"/>
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
};