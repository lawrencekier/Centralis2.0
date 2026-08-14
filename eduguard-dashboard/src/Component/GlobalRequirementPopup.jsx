import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../Context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FaBell, FaTimes, FaArrowRight } from 'react-icons/fa';
import './Style/GlobalRequirementPopup.css';

const GlobalRequirementPopup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [newRequirements, setNewRequirements] = useState([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const checkForNewRequirements = async () => {
      if (!user) return;
      
      try {
        // Fetch all active requirements sorted by newest first
        const { data, error } = await supabase
          .from('requirements')
          .select('*')
          .eq('active', true)
          .order('created_at', { ascending: false });
          
        if (error || !data || data.length === 0) return;
        
        // Filter those assigned to this user
        const roleStr = user.role || user.user_metadata?.role;
        const assignedReqs = data.filter(req => {
          const isRoleAssigned = !req.assigned_roles || req.assigned_roles.length === 0 || req.assigned_roles.includes(roleStr);
          const isUserAssigned = req.assigned_users && req.assigned_users.includes(user.id);
          return isRoleAssigned || isUserAssigned;
        });

        if (assignedReqs.length === 0) return;
        
        const lastSeenId = localStorage.getItem(`last_seen_req_${user.id}`);
        let newReqs = [];

        if (!lastSeenId) {
          // First time logging in or no history, just show the latest 1 to avoid spam
          newReqs = [assignedReqs[0]];
        } else {
          // Find the index of the last seen requirement
          const lastSeenIndex = assignedReqs.findIndex(req => String(req.requirement_id) === lastSeenId);
          
          if (lastSeenIndex === 0) {
            // The latest requirement is the one we last saw, so no new requirements
            return;
          } else if (lastSeenIndex > 0) {
            // Everything before the last seen index is new
            newReqs = assignedReqs.slice(0, lastSeenIndex);
          } else {
            // The last seen ID was not found in the active list (e.g. it was deleted)
            // Just show the latest 1 to avoid spam
            newReqs = [assignedReqs[0]];
          }
        }
        
        if (newReqs.length > 0) {
          setNewRequirements(newReqs);
          // Mark the very latest one as seen immediately
          localStorage.setItem(`last_seen_req_${user.id}`, newReqs[0].requirement_id);
          // Small delay before popping up for smoother UX
          setTimeout(() => setIsVisible(true), 800);
        }
      } catch (err) {
        console.error("Popup fetch error:", err);
      }
    };
    
    checkForNewRequirements();
  }, [user]);

  const handleClose = () => {
    setIsVisible(false);
    if (newRequirements.length > 0) {
      localStorage.setItem(`last_seen_req_${user?.id}`, newRequirements[0].requirement_id);
    }
  };

  const handleView = () => {
    handleClose();
    navigate('/Requirement'); // Redirects to the requirements page
  };

  if (!isVisible || newRequirements.length === 0) return null;

  const count = newRequirements.length;
  const isSingle = count === 1;
  const singleReq = newRequirements[0];

  return (
    <div className="global-req-popup-overlay" onClick={handleClose}>
      <div className="global-req-popup-content pop-in-anim" onClick={(e) => e.stopPropagation()}>
        <button className="req-popup-close" onClick={handleClose} aria-label="Close">
          <FaTimes />
        </button>
        <div className="req-popup-icon">
          <FaBell />
        </div>
        <div className="req-popup-text">
          <h3>{isSingle ? 'New Requirement Added' : 'New Requirements Added'}</h3>
          
          {isSingle ? (
            <>
              <p><strong>{singleReq.requirement_name}</strong> has been assigned to you.</p>
              {singleReq.due_date && (
                <span className="req-popup-due">Due: {new Date(singleReq.due_date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
              )}
            </>
          ) : (
            <p>You have <strong>{count} new requirements</strong> assigned to you.</p>
          )}

        </div>
        <button className="req-popup-btn" onClick={handleView}>
          View Now <FaArrowRight style={{ fontSize: '12px' }} />
        </button>
      </div>
    </div>
  );
};

export default GlobalRequirementPopup;
