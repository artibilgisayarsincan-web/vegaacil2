import { useState, useEffect } from 'react';
import { toast } from 'sonner@2.0.3';
import { publicAnonKey } from '../utils/supabase/info';

export interface EscalationRule {
  id: string;
  name: string;
  description: string;
  incidentTypes: string[]; // ['health', 'fire', 'security', etc.]
  incidentPriorities: string[]; // ['low', 'medium', 'high', 'critical']
  timeThresholdMinutes: number;
  escalationLevel: number; // 0 = first escalation, 1 = second, etc.
  action: 'notify_supervisor' | 'notify_management' | 'auto_assign' | 'emergency_broadcast';
  targetDepartments?: string[];
  targetRoles?: string[];
  isActive: boolean;
  priority: number; // Rule execution priority (lower number = higher priority)
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface EscalationTracking {
  incidentId: string;
  currentLevel: number;
  lastEscalationAt: string;
  nextEscalationAt: string;
  targetDepartments: string[];
  notifiedUsers: string[];
  escalationHistory: EscalationHistoryEntry[];
}

export interface EscalationHistoryEntry {
  level: number;
  ruleId: string;
  action: string;
  timestamp: string;
  targetUsers: string[];
}

export function useEscalationRules() {
  const [rules, setRules] = useState<EscalationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch escalation rules from backend
  const fetchRules = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/functions/v1/make-server-a25d9934/escalation-rules`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRules(data.rules || []);
        setIsConnected(true);
        console.log('✅ Escalation rules fetched:', data.rules?.length || 0);
      } else {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }
    } catch (err) {
      console.error('❌ Failed to fetch escalation rules:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsConnected(false);
      
      // Use demo data as fallback
      setRules(getDemoEscalationRules());
      toast.warning('Escalation rules offline - using demo data');
    } finally {
      setLoading(false);
    }
  };

  // Add new escalation rule
  const addRule = async (ruleData: Omit<EscalationRule, 'id' | 'createdAt' | 'createdBy'>): Promise<boolean> => {
    try {
      setLoading(true);

      const response = await fetch(`/functions/v1/make-server-a25d9934/escalation-rules`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify(ruleData)
      });

      if (response.ok) {
        const data = await response.json();
        setRules(prev => [...prev, data.rule]);
        toast.success('Escalation rule created successfully');
        console.log('✅ Escalation rule created:', data.rule.id);
        return true;
      } else {
        throw new Error(await response.text());
      }
    } catch (err) {
      console.error('❌ Failed to create escalation rule:', err);
      toast.error('Failed to create escalation rule');
      
      // Fallback: add to local state for demo
      const newRule: EscalationRule = {
        ...ruleData,
        id: `demo_${Date.now()}`,
        createdAt: new Date().toISOString(),
        createdBy: 'demo_user'
      };
      setRules(prev => [...prev, newRule]);
      toast.warning('Rule added locally (demo mode)');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Update escalation rule
  const updateRule = async (id: string, updates: Partial<EscalationRule>): Promise<boolean> => {
    try {
      setLoading(true);

      const response = await fetch(`/functions/v1/make-server-a25d9934/escalation-rules/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        const data = await response.json();
        setRules(prev => prev.map(rule => rule.id === id ? data.rule : rule));
        toast.success('Escalation rule updated successfully');
        console.log('✅ Escalation rule updated:', id);
        return true;
      } else {
        throw new Error(await response.text());
      }
    } catch (err) {
      console.error('❌ Failed to update escalation rule:', err);
      toast.error('Failed to update escalation rule');
      
      // Fallback: update local state for demo
      setRules(prev => prev.map(rule => 
        rule.id === id ? { ...rule, ...updates, updatedAt: new Date().toISOString() } : rule
      ));
      toast.warning('Rule updated locally (demo mode)');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Delete escalation rule
  const deleteRule = async (id: string): Promise<boolean> => {
    try {
      setLoading(true);

      const response = await fetch(`/functions/v1/make-server-a25d9934/escalation-rules/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });

      if (response.ok) {
        setRules(prev => prev.filter(rule => rule.id !== id));
        toast.success('Escalation rule deleted successfully');
        console.log('✅ Escalation rule deleted:', id);
        return true;
      } else {
        throw new Error(await response.text());
      }
    } catch (err) {
      console.error('❌ Failed to delete escalation rule:', err);
      toast.error('Failed to delete escalation rule');
      
      // Fallback: remove from local state for demo
      setRules(prev => prev.filter(rule => rule.id !== id));
      toast.warning('Rule deleted locally (demo mode)');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Process escalations manually (normally done by background jobs)
  const processEscalations = async (): Promise<boolean> => {
    try {
      const response = await fetch(`/functions/v1/make-server-a25d9934/process-escalations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`Processed ${data.processedCount} escalations`);
        console.log('✅ Escalations processed:', data.processedCount);
        return true;
      } else {
        throw new Error(await response.text());
      }
    } catch (err) {
      console.error('❌ Failed to process escalations:', err);
      toast.error('Failed to process escalations');
      return false;
    }
  };

  // Get demo escalation rules for fallback
  const getDemoEscalationRules = (): EscalationRule[] => {
    return [
      {
        id: 'demo_rule_1',
        name: 'Critical Health Emergency Escalation',
        description: 'Escalate critical health emergencies to management after 5 minutes',
        incidentTypes: ['health'],
        incidentPriorities: ['critical'],
        timeThresholdMinutes: 5,
        escalationLevel: 0,
        action: 'notify_management',
        targetDepartments: ['Sağlık', 'İşletme'],
        isActive: true,
        priority: 1,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      },
      {
        id: 'demo_rule_2',
        name: 'Fire Emergency Auto-Assignment',
        description: 'Auto-assign fire emergencies to available security personnel after 2 minutes',
        incidentTypes: ['fire'],
        incidentPriorities: ['high', 'critical'],
        timeThresholdMinutes: 2,
        escalationLevel: 0,
        action: 'auto_assign',
        targetDepartments: ['Güvenlik', 'Teknik'],
        isActive: true,
        priority: 2,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      },
      {
        id: 'demo_rule_3',
        name: 'General High Priority Escalation',
        description: 'Escalate high priority incidents to supervisors after 15 minutes',
        incidentTypes: ['security', 'technical', 'health', 'fire'],
        incidentPriorities: ['high'],
        timeThresholdMinutes: 15,
        escalationLevel: 0,
        action: 'notify_supervisor',
        isActive: true,
        priority: 3,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      },
      {
        id: 'demo_rule_4',
        name: 'Emergency Broadcast for Unresolved Critical',
        description: 'Send emergency broadcast for critical incidents unresolved after 10 minutes',
        incidentTypes: ['fire', 'health', 'security'],
        incidentPriorities: ['critical'],
        timeThresholdMinutes: 10,
        escalationLevel: 1,
        action: 'emergency_broadcast',
        isActive: true,
        priority: 1,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      },
      {
        id: 'demo_rule_5',
        name: 'Medium Priority Department Notification',
        description: 'Notify department supervisors for medium priority incidents after 30 minutes',
        incidentTypes: ['cleaning', 'technical', 'other'],
        incidentPriorities: ['medium'],
        timeThresholdMinutes: 30,
        escalationLevel: 0,
        action: 'notify_supervisor',
        isActive: true,
        priority: 4,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      }
    ];
  };

  // Utility functions
  const getActiveRules = () => rules.filter(rule => rule.isActive);
  
  const getRulesForIncidentType = (incidentType: string) => 
    rules.filter(rule => rule.incidentTypes.includes(incidentType));
  
  const getRulesForPriority = (priority: string) =>
    rules.filter(rule => rule.incidentPriorities.includes(priority));

  const getActionDisplayName = (action: string): string => {
    const actionNames = {
      'notify_supervisor': 'Amirleri Bilgilendir',
      'notify_management': 'Yönetimi Bilgilendir',
      'auto_assign': 'Otomatik Atama',
      'emergency_broadcast': 'Acil Yayın'
    };
    return actionNames[action] || action;
  };

  const getIncidentTypeDisplayName = (type: string): string => {
    const typeNames = {
      'health': 'Sağlık',
      'fire': 'Yangın',
      'security': 'Güvenlik',
      'technical': 'Teknik',
      'cleaning': 'Temizlik',
      'other': 'Diğer'
    };
    return typeNames[type] || type;
  };

  const getPriorityDisplayName = (priority: string): string => {
    const priorityNames = {
      'low': 'Düşük',
      'medium': 'Orta',
      'high': 'Yüksek',
      'critical': 'Kritik'
    };
    return priorityNames[priority] || priority;
  };

  // Initialize data
  useEffect(() => {
    fetchRules();
  }, []);

  return {
    // State
    rules,
    loading,
    error,
    isConnected,
    
    // Actions
    fetchRules,
    addRule,
    updateRule,
    deleteRule,
    processEscalations,
    
    // Computed data
    activeRules: getActiveRules(),
    
    // Utility functions
    getRulesForIncidentType,
    getRulesForPriority,
    getActionDisplayName,
    getIncidentTypeDisplayName,
    getPriorityDisplayName
  };
}

export default useEscalationRules;