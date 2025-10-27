import React from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({ 
  icon, 
  title, 
  description, 
  actionLabel, 
  onAction, 
  className = "" 
}: EmptyStateProps) {
  return (
    <Card className={`shadow-medium hover-lift animate-scale-in ${className}`}>
      <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-2xl flex items-center justify-center mb-6 shadow-soft animate-bounce-in">
          {icon}
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">{title}</h3>
        <p className="text-muted-foreground text-center max-w-sm leading-relaxed mb-6">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button 
            onClick={onAction}
            className="bg-gradient-to-r from-primary to-blue-700 hover:from-blue-700 hover:to-indigo-700 shadow-medium hover:shadow-lg rounded-xl font-semibold px-6"
          >
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}