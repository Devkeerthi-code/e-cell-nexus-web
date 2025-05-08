
import { motion, AnimatePresence } from "framer-motion";
import { useState } from 'react';

interface EventTabProps {
  id: string;
  name: string;
  active: boolean;
  onClick: () => void;
}

const EventTab = ({ id, name, active, onClick }: EventTabProps) => {
  return (
    <button
      onClick={onClick}
      className={`relative px-5 py-3 text-lg font-medium rounded-lg transition-all duration-300 ${
        active 
          ? 'text-white' 
          : 'text-gray-600 hover:text-gray-800'
      }`}
    >
      {name}
      {active && (
        <motion.div 
          layoutId="activeTab"
          className="absolute inset-0 bg-ecell-blue rounded-lg shadow-lg -z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      )}
    </button>
  );
};

interface EventTabsProps {
  tabs: {
    id: string;
    name: string;
  }[];
  activeTab: string;
  onTabChange: (id: string) => void;
}

const EventTabs = ({ tabs, activeTab, onTabChange }: EventTabsProps) => {
  return (
    <div className="flex flex-wrap justify-center gap-2 p-2 bg-ecell-gray rounded-xl">
      {tabs.map((tab) => (
        <EventTab
          key={tab.id}
          id={tab.id}
          name={tab.name}
          active={activeTab === tab.id}
          onClick={() => onTabChange(tab.id)}
        />
      ))}
    </div>
  );
};

export default EventTabs;
