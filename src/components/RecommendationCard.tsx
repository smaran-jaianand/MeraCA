// Component to display recommendation cards
'use client';

import React from 'react';
import { Recommendation } from '@/types';

interface RecommendationCardProps {
  recommendation: Recommendation;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation }) => {
  const getPriorityColor = () => {
    switch (recommendation.priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = () => {
    switch (recommendation.type) {
      case 'idle_cash_utilization':
        return '💰';
      case 'debt_optimization':
        return '📉';
      case 'investment_opportunity':
        return '📈';
      default:
        return '💡';
    }
  };

  const formatCurrency = (amount: number | undefined) => {
    if (!amount) return '';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  return (
    <div className="border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex items-center">
          <span className="text-2xl mr-3">{getTypeIcon()}</span>
          <h3 className="font-semibold text-lg">{recommendation.title}</h3>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor()}`}>
          {recommendation.priority} priority
        </span>
      </div>

      <p className="text-gray-700 mt-4">{recommendation.description}</p>

      {recommendation.potentialSavings && (
        <div className="mt-3 p-3 bg-blue-50 rounded-md">
          <p className="text-sm text-blue-800">
            Potential savings: <strong>{formatCurrency(recommendation.potentialSavings)}</strong> annually
          </p>
        </div>
      )}

      <div className="mt-4">
        <h4 className="font-medium text-gray-900 mb-2">Rationale:</h4>
        <p className="text-gray-600 text-sm">{recommendation.rationale}</p>
      </div>

      <div className="mt-4">
        <h4 className="font-medium text-gray-900 mb-2">Action Steps:</h4>
        <ul className="list-disc pl-5 space-y-1">
          {recommendation.actionSteps.map((step, index) => (
            <li key={index} className="text-gray-600 text-sm">
              {step}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default RecommendationCard;