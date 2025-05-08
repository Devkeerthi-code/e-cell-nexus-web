
import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';

interface VerticalCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  route: string;
}

const VerticalCard = ({ title, description, icon: Icon, color, route }: VerticalCardProps) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(route);
  };

  return (
    <Card 
      className={`relative overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-lg cursor-pointer border-t-4 h-full`}
      style={{ borderTopColor: color }}
      onClick={handleClick}
    >
      <CardContent className="pt-6 pb-4 flex flex-col h-full">
        <div className="flex items-center gap-3 mb-3">
          <div 
            className="p-2 rounded-md"
            style={{ backgroundColor: `${color}20` }}
          >
            <Icon className="w-6 h-6" style={{ color: color }} />
          </div>
          <h3 className="font-bold text-xl">{title}</h3>
        </div>
        <p className="text-gray-600 text-sm mb-4 flex-grow">{description}</p>
        <Button 
          className="w-full mt-auto justify-between group" 
          style={{ backgroundColor: color }}
        >
          Learn More
          <span className="transform transition-transform duration-300 group-hover:translate-x-1">→</span>
        </Button>
      </CardContent>
    </Card>
  );
};

export default VerticalCard;
