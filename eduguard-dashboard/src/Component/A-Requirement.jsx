import React, { useState, useEffect } from "react";
import { FaSearch, FaPlus, FaTrash, FaEdit, FaRegBell, FaTimes, FaCalendarAlt, FaClock, FaCheckSquare, FaChevronLeft, FaChevronRight, FaArchive, FaUndo, FaGraduationCap } from "react-icons/fa";
import { useAlert } from './AlertModal';
import ConfirmModal from './ConfirmModal';
import "./Style/A-Requirement.css"; 

const RequirementsPage = () => {
  const showAlert = useAlert();
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Tab State & Selection State
  const [activeTab, setActiveTab] = useState("materials"); 
  const [selectedReqs, setSelectedReqs] = useState([]);
  
  // Archiving & Rollover State
  const [showArchived, setShowArchived] = useState(false);
  const [showRolloverModal, setShowRolloverModal] = useState(false);
  const [rolloverSelections, setRolloverSelections] = useState([]);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  
  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
  const [confirmRestoreState, setConfirmRestoreState] = useState({ isOpen: false, ids: [] });
  
  // Academic Period State
  const [activePeriod, setActivePeriod] = useState(null);
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [newPeriod, setNewPeriod] = useState({ academic_year: "", semester: "1st Semester" });
  const [periodLoading, setPeriodLoading] = useState(false);
  
  const [newReq, setNewReq] = useState({
    requirement_name: "", category: "materials", needs_approval: true, semester_based: true,
    due_date: "", auto_reminders: true
  });
  
  const [teachers, setTeachers] = useState([]);
  const [assignRoles, setAssignRoles] = useState(["instructor", "lead_instructor"]);
  const [assignUsers, setAssignUsers] = useState([]);

  const [bulkDeadline, setBulkDeadline] = useState({
    due_date: "", auto_reminders: true
  });

  const limit = 10;

  // Fetch active academic period on mount
  useEffect(() => {
    fetchActivePeriod();
  }, []);

  // Fetch when Tab, Page, Search, or Archive status changes
  useEffect(() => {
    fetchRequirements();
    setSelectedReqs([]);
    fetchTeachers();
  }, [currentPage, searchTerm, activeTab, showArchived]);

  const fetchActivePeriod = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/academic-periods/active");
      if (res.ok) {
        const data = await res.json();
        setActivePeriod(data);
      }
    } catch (err) { console.error("Failed to fetch active period"); }
  };

  const handleCreatePeriod = async () => {
    if (!newPeriod.academic_year.trim()) {
      showAlert("Please enter an academic year (e.g. 2026-2027)", "warning");
      return;
    }
    setPeriodLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/academic-periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPeriod)
      });
      if (res.ok) {
        const result = await res.json();
        setActivePeriod(result.data);
        setShowPeriodModal(false);
        setNewPeriod({ academic_year: "", semester: "1st Semester" });
        showAlert("New academic period started! Previous periods marked as Completed.", "success");
        fetchRequirements();
      } else {
        const err = await res.json();
        throw new Error(err.error);
      }
    } catch (err) {
      showAlert("Failed to create period: " + err.message, "error");
    } finally {
      setPeriodLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const res = await fetch("http://localhost:5000/users");
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.filter(u => u.role === "instructor" || u.role === "lead_instructor") || []);
      }
    } catch(err) { console.error("Failed to load teachers"); }
  };

  const fetchRequirements = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:5000/requirements?page=${currentPage}&limit=${limit}&search=${searchTerm}&category=${activeTab}&is_archived=${showArchived}`
      );
      const result = await res.json();
      setRequirements(result.data || []);
      setTotalItems(result.total || 0);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  // --- ROW SELECTION LOGIC ---
  const handleSelectRow = (id) => {
    setSelectedReqs(prev => 
      prev.includes(id) ? prev.filter(reqId => reqId !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedReqs(requirements.map(req => req.requirement_id));
    } else {
      setSelectedReqs([]);
    }
  };

  // --- ARCHIVING ACTIONS ---
  const handleArchive = async (idsToArchive) => {
    if (!idsToArchive || idsToArchive.length === 0) return;
    if (!window.confirm(`Are you sure you want to archive ${idsToArchive.length} requirement(s)?`)) return;
    try {
      const res = await fetch("http://localhost:5000/requirements/archive", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requirement_ids: idsToArchive })
      });
      if (res.ok) {
        setSelectedReqs([]);
        fetchRequirements();
      }
    } catch (err) { console.error(err); showAlert("Failed to archive", "error"); }
  };

  const handleRestore = (idsToRestore) => {
    if (!idsToRestore || idsToRestore.length === 0) return;
    setConfirmRestoreState({ isOpen: true, ids: idsToRestore });
  };

  const executeRestore = async () => {
    const idsToRestore = confirmRestoreState.ids;
    setConfirmRestoreState({ isOpen: false, ids: [] });
    
    try {
      const res = await fetch("http://localhost:5000/requirements/restore", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requirement_ids: idsToRestore })
      });
      if (res.ok) {
        setSelectedReqs([]);
        fetchRequirements();
      }
    } catch (err) { console.error(err); showAlert("Failed to restore", "error"); }
  };

  const processRollover = async () => {
    const toArchive = requirements.filter(r => !rolloverSelections.includes(r.requirement_id)).map(r => r.requirement_id);
    if (toArchive.length > 0) {
      try {
        const res = await fetch("http://localhost:5000/requirements/archive", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requirement_ids: toArchive })
        });
        if (res.ok) {
          fetchRequirements();
        }
      } catch (err) { console.error(err); showAlert("Failed to process rollover archiving", "error"); }
    }
    setShowRolloverModal(false);
    showAlert("New semester started successfully!", "success");
  };

  // --- ACTIONS ---
  const handleAddRequirement = async () => {
    try {
      const res = await fetch("http://localhost:5000/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newReq, 
          category: activeTab,
          due_date: newReq.due_date || null,
          grace_period_hours: 0,
          auto_reminders: newReq.auto_reminders,
          assigned_roles: assignRoles,
          assigned_users: assignUsers
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewReq({ requirement_name: "", category: "materials", needs_approval: true, semester_based: true, due_date: "", auto_reminders: true });
        setAssignRoles(["instructor", "lead_instructor"]);
        setAssignUsers([]);
        setCurrentPage(1);
        fetchRequirements();
      }
    } catch (err) { showAlert("Failed to add record", "error"); }
  };

 const handleSaveBulkDeadlines = async () => {
    try {
      const res = await fetch("http://localhost:5000/requirements/bulk-deadline", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirement_ids: selectedReqs, 
          category: activeTab,
          due_date: bulkDeadline.due_date,
          grace_period_hours: 0,
          auto_reminders: bulkDeadline.auto_reminders
        })
      });

      if (res.ok) {
        showAlert(`Successfully applied deadlines to ${selectedReqs.length} requirements!`, "success");
        setShowDeadlineModal(false); 
        setSelectedReqs([]); 
        fetchRequirements(); 
      } else {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to save");
      }
    } catch (err) { 
      console.error(err);
      showAlert("Failed to save deadlines.", "error"); 
    }
  };
  
  const totalPages = Math.ceil(totalItems / limit);
  const isAllSelected = requirements.length > 0 && selectedReqs.length === requirements.length;

  return (
    <div className="req-management-wrapper">
      <header className="responsive-header">
        <div className="header-left">
          <h2 style={{
            fontSize: '28px', fontWeight: 700,
            color: '#6B2A2D', margin: 0
          }}>System Requirements</h2>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Configure and track faculty submission requirements</p>
        </div>
        <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Active Period Badge */}
          {activePeriod && (
            <div className="req-period-badge">
              <FaGraduationCap style={{ fontSize: '14px' }} />
              <span>{activePeriod.academic_year} • {activePeriod.semester}</span>
              <span className="req-period-status-dot"></span>
            </div>
          )}
          <div style={{
            display: 'flex', alignItems: 'center', background: 'white',
            border: '1px solid #e2e8f0', borderRadius: '12px', padding: '8px 16px',
            minWidth: '320px', transition: 'all 0.2s ease'
          }}>
            <FaSearch style={{ color: '#94a3b8', fontSize: '16px' }} />
            <input 
              type="text" 
              placeholder="Quick search..." 
              style={{
                border: 'none', outline: 'none', background: 'transparent',
                marginLeft: '10px', fontSize: '14px', width: '100%'
              }}
            />
          </div>
          <div className="req-notification-trigger" style={{ marginLeft: '5px' }}>
            <FaRegBell /><span className="req-dot-indicator"></span>
          </div>
        </div>
      </header>

      <div style={{ marginTop: '90px' }}>

      {/* Categories per Tab UI */}
      <div className="req-tabs-container">
        <button className={`req-tab-btn ${activeTab === "materials" ? "active" : ""}`} onClick={() => {setActiveTab("materials"); setCurrentPage(1);}}>
          Course Materials
        </button>
        <button className={`req-tab-btn ${activeTab === "assessment" ? "active" : ""}`} onClick={() => {setActiveTab("assessment"); setCurrentPage(1);}}>
          Assessments
        </button>
        <button className={`req-tab-btn ${activeTab === "teacher_documents" ? "active" : ""}`} onClick={() => {setActiveTab("teacher_documents"); setCurrentPage(1);}}>
          Teacher Documents
        </button>
      </div>

      <div className="req-card-view">
        <div className="req-toolbar">
          <div className="req-input-group">
            <FaSearch className="req-icon-gray" />
            <input 
              type="text" 
              placeholder={`Search ${activeTab.replace("_", " ")}...`} 
              value={searchTerm} 
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }} 
            />
          </div>
          
          <div className="req-action-group">
            <button 
              className="req-btn-secondary" 
              style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', background: showArchived ? '#f1f5f9' : 'white', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }}
              onClick={() => { setShowArchived(!showArchived); setCurrentPage(1); }}
            >
              {showArchived ? 'View Active' : 'View Archives'}
            </button>

            {!showArchived && (
              <>
                <button 
                  className="req-btn-secondary" 
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #6B2A2D', color: '#6B2A2D', background: '#fef2f2', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }}
                  onClick={() => setShowPeriodModal(true)}
                >
                  <FaGraduationCap style={{ marginRight: '4px' }} /> Start New Period
                </button>
                <button 
                  className="req-btn-secondary" 
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #D96B18', color: '#D96B18', background: '#fff7ed', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }}
                  onClick={() => {
                    setRolloverSelections(requirements.map(r => r.requirement_id));
                    setShowRolloverModal(true);
                  }}
                >
                  Semester Rollover
                </button>
              </>
            )}

            {/* Show Action buttons ONLY if items are selected */}
            {selectedReqs.length > 0 && (
              <>
                {!showArchived ? (
                  <>
                    <button className="req-btn-deadline" onClick={() => setShowDeadlineModal(true)}>
                      <FaCalendarAlt /> Set Deadline ({selectedReqs.length})
                    </button>
                    <button className="req-btn-secondary" style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #ef4444', color: '#ef4444', background: '#fef2f2', cursor: 'pointer' }} onClick={() => handleArchive(selectedReqs)}>
                      Archive ({selectedReqs.length})
                    </button>
                  </>
                ) : (
                  <button className="req-btn-secondary" style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #3b82f6', color: '#3b82f6', background: '#eff6ff', cursor: 'pointer' }} onClick={() => handleRestore(selectedReqs)}>
                    Restore ({selectedReqs.length})
                  </button>
                )}
              </>
            )}

            {!showArchived && (
              <button className="req-btn-primary" onClick={() => setShowAddModal(true)}>
                <FaPlus /> Add Requirement
              </button>
            )}
          </div>
        </div>

        <div className="req-table-responsive">
          <table className="req-data-table">
            <thead>
              <tr>
                {/* Master Checkbox */}
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input type="checkbox" className="req-row-checkbox" checked={isAllSelected} onChange={handleSelectAll} />
                </th>
                <th>Requirement Name</th>
                <th>Semester</th>
                <th>Deadline</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{textAlign: 'center', padding: '40px'}}>Loading data...</td></tr>
              ) : requirements.length === 0 ? (
                <tr><td colSpan="5" style={{textAlign: 'center', padding: '40px', color: '#64748b'}}>No requirements found in this category.</td></tr>
              ) : (
                requirements.map((req) => {
                  const isSelected = selectedReqs.includes(req.requirement_id);
                  const isOverdue = req.due_date && new Date(req.due_date) < new Date();
                  
                  return (
                    <tr key={req.requirement_id} className={`${isOverdue ? "req-row-overdue" : ""} ${isSelected ? "req-row-selected" : ""}`}>
                      <td style={{ textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          className="req-row-checkbox"
                          checked={isSelected} 
                          onChange={() => handleSelectRow(req.requirement_id)} 
                        />
                      </td>
                      <td className="req-font-bold">{req.requirement_name}</td>
                      <td>
                        <span className={`req-pill-badge ${req.semester_based ? "sem-based" : "sem-perm"}`}>
                          {req.semester_based ? "Per Semester" : "Permanent"}
                        </span>
                      </td>
                      <td className={isOverdue ? "req-text-danger" : "req-text-light"}>
                        {req.due_date ? new Date(req.due_date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : "Not Set"}
                        {isOverdue && <span className="req-overdue-tag">Overdue</span>}
                      </td>
                      <td>
                        <div className="req-btn-stack">
                          {!showArchived && <FaEdit className="req-edit-btn" title="Edit" />}
                          {!showArchived ? (
                            <FaArchive className="req-edit-btn" style={{ color: '#D96B18', cursor: 'pointer' }} onClick={() => handleArchive([req.requirement_id])} title="Archive" />
                          ) : (
                            <FaUndo className="req-edit-btn" style={{ color: '#3b82f6', cursor: 'pointer' }} onClick={() => handleRestore([req.requirement_id])} title="Restore" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="req-pagination-row">
          <div className="req-page-info">Showing {requirements.length} of {totalItems} entries</div>
          <div className="req-pager">
            <button className="req-pager-btn" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)}>
              <FaChevronLeft />
            </button>
            <span style={{ padding: '0 12px', fontSize: '13px', color: '#475569' }}>Page {currentPage} of {totalPages || 1}</span>
            <button className="req-pager-btn" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(currentPage + 1)}>
              <FaChevronRight />
            </button>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------
          MODAL: SEMESTER ROLLOVER WIZARD
      ------------------------------------------------------------- */}
      {showRolloverModal && (
        <div className="req-overlay">
          <div className="req-modal-container" style={{ maxWidth: '600px' }}>
            <div className="req-modal-header">
              <div className="req-modal-title">
                <h3>Start New Semester</h3>
                <p>Select which requirements to <strong style={{color: '#6B2A2D'}}>KEEP ACTIVE</strong>. Unselected ones will be archived.</p>
              </div>
              <FaTimes className="req-modal-close" onClick={() => setShowRolloverModal(false)} />
            </div>
            <div className="req-form-box" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {requirements.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>No active requirements to rollover.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {requirements.map(req => (
                    <label key={req.requirement_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: rolloverSelections.includes(req.requirement_id) ? '#fef2f2' : '#f8fafc', border: `1px solid ${rolloverSelections.includes(req.requirement_id) ? '#fecdd3' : '#e2e8f0'}`, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease' }}>
                      <input 
                        type="checkbox" 
                        style={{ width: '18px', height: '18px', accentColor: '#6B2A2D' }}
                        checked={rolloverSelections.includes(req.requirement_id)}
                        onChange={(e) => {
                          setRolloverSelections(prev => 
                            e.target.checked 
                              ? [...prev, req.requirement_id] 
                              : prev.filter(id => id !== req.requirement_id)
                          );
                        }} 
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600, color: '#1C1917' }}>{req.requirement_name}</span>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>Current Status: {req.active ? 'Active' : 'Archived'}</span>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div className="req-modal-footer">
              <button className="req-btn-save" onClick={processRollover}>Process Rollover</button>
              <button className="req-btn-cancel" onClick={() => setShowRolloverModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL 1: ADD NEW REQUIREMENT
      ------------------------------------------------------------- */}
      {showAddModal && (
        <div className="req-overlay">
          <div className="req-modal-container">
            <div className="req-modal-header">
              <div className="req-modal-title"><h3>Add {activeTab.replace("_", " ")}</h3><p>Configure a new academic item.</p></div>
              <FaTimes className="req-modal-close" onClick={() => setShowAddModal(false)} />
            </div>
            <div className="req-form-box">
              <div className="req-form-field">
                <label className="req-form-label">Requirement Name</label>
                <input className="req-modal-input" type="text" placeholder="e.g. Midterm TOS" value={newReq.requirement_name} onChange={(e) => setNewReq({...newReq, requirement_name: e.target.value})} />
              </div>
              <div className="req-checkbox-grid">
                <div className="req-check-item">
                  <input type="checkbox" id="na" checked={newReq.needs_approval} onChange={(e) => setNewReq({...newReq, needs_approval: e.target.checked})} />
                  <label htmlFor="na">Needs Acknowledgement</label>
                </div>
                <div className="req-check-item">
                  <input type="checkbox" id="sb" checked={newReq.semester_based} onChange={(e) => setNewReq({...newReq, semester_based: e.target.checked})} />
                  <label htmlFor="sb">Semester Based</label>
                </div>
              </div>

              <div className="req-form-field" style={{ marginTop: '15px' }}>
                <label className="req-form-label" style={{ marginBottom: '8px' }}>Assign By Role</label>
                <div style={{ display: 'flex', gap: '15px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <input 
                      type="checkbox" 
                      checked={assignRoles.includes("instructor")}
                      onChange={(e) => {
                        setAssignRoles(prev => e.target.checked ? [...prev, "instructor"] : prev.filter(r => r !== "instructor"));
                      }} 
                    />
                    Instructor
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <input 
                      type="checkbox" 
                      checked={assignRoles.includes("lead_instructor")}
                      onChange={(e) => {
                        setAssignRoles(prev => e.target.checked ? [...prev, "lead_instructor"] : prev.filter(r => r !== "lead_instructor"));
                      }} 
                    />
                    Lead Instructor
                  </label>
                </div>
              </div>

              <div className="req-form-field" style={{ marginTop: '15px' }}>
                <label className="req-form-label" style={{ marginBottom: '8px' }}>Assign to Specific Users</label>
                <div style={{ maxHeight: '120px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px', background: '#f8fafc' }}>
                  {teachers.map(t => (
                    <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '13px' }}>
                      <input 
                        type="checkbox" 
                        checked={assignUsers.includes(t.id) || assignRoles.includes(t.role)}
                        disabled={assignRoles.includes(t.role)}
                        onChange={(e) => {
                          setAssignUsers(prev => e.target.checked ? [...prev, t.id] : prev.filter(id => id !== t.id));
                        }} 
                      />
                      {t.first_name} {t.last_name} <span style={{ color: '#94a3b8' }}>({t.role === 'lead_instructor' ? 'Lead' : 'Instructor'})</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Deadline Section */}
              <div className="req-form-field" style={{ marginTop: '16px' }}>
                <label className="req-form-label"><FaCalendarAlt style={{ marginRight: '6px', color: '#64748b' }} />Set Deadline (Optional)</label>
                <input 
                  className="req-modal-input" 
                  type="datetime-local" 
                  value={newReq.due_date} 
                  onChange={(e) => setNewReq({...newReq, due_date: e.target.value})} 
                />
              </div>

              <div className="req-check-item" style={{ marginTop: '12px', background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <input 
                  type="checkbox" 
                  id="add-remind" 
                  checked={newReq.auto_reminders} 
                  onChange={(e) => setNewReq({...newReq, auto_reminders: e.target.checked})} 
                />
                <label htmlFor="add-remind"><FaClock style={{marginRight: '5px', color: '#64748b'}}/>Enable 24h Auto-Reminders</label>
              </div>
            </div>
            <div className="req-modal-footer">
              <button className="req-btn-save" onClick={handleAddRequirement}>Create Record</button>
              <button className="req-btn-cancel" onClick={() => setShowAddModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL 2: BULK DEADLINE CUSTOMIZATION
      ------------------------------------------------------------- */}
      {showDeadlineModal && (
        <div className="req-overlay">
          <div className="req-modal-container" style={{ maxWidth: '550px' }}>
            <div className="req-modal-header">
              <div className="req-modal-title">
                <h3>Set Deadline</h3>
                <p>Applying to <strong style={{color: '#4A1D1F'}}>{selectedReqs.length}</strong> selected requirements.</p>
              </div>
              <FaTimes className="req-modal-close" onClick={() => setShowDeadlineModal(false)} />
            </div>
            <div className="req-form-box">
              <div className="req-form-field">
                <label className="req-form-label">Target Deadline (Date & Time)</label>
                <input 
                  className="req-modal-input" 
                  type="datetime-local" 
                  value={bulkDeadline.due_date} 
                  onChange={(e) => setBulkDeadline({...bulkDeadline, due_date: e.target.value})} 
                />
              </div>
              
              <div className="req-check-item" style={{ marginTop: '15px', background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <input 
                  type="checkbox" 
                  id="bulk-remind" 
                  checked={bulkDeadline.auto_reminders} 
                  onChange={(e) => setBulkDeadline({...bulkDeadline, auto_reminders: e.target.checked})} 
                />
                <label htmlFor="bulk-remind"><FaClock style={{marginRight: '5px', color: '#64748b'}}/>Enable 24h Auto-Reminders for missing submissions</label>
              </div>
            </div>
            <div className="req-modal-footer">
              <button className="req-btn-save" onClick={handleSaveBulkDeadlines}>Apply Deadlines</button>
              <button className="req-btn-cancel" onClick={() => setShowDeadlineModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: START NEW ACADEMIC PERIOD */}
      {showPeriodModal && (
        <div className="req-overlay">
          <div className="req-modal-container" style={{ maxWidth: '480px' }}>
            <div className="req-modal-header">
              <div className="req-modal-title">
                <h3>Start New Academic Period</h3>
                <p>This will mark all previous periods as <strong style={{color: '#D96B18'}}>Completed</strong> and create a new active period.</p>
              </div>
              <FaTimes className="req-modal-close" onClick={() => setShowPeriodModal(false)} />
            </div>
            <div className="req-form-box">
              {activePeriod && (
                <div className="req-current-period-info">
                  <span className="req-period-info-label">Current Active Period</span>
                  <span className="req-period-info-value">
                    <FaGraduationCap style={{ marginRight: '6px' }} />
                    {activePeriod.academic_year} — {activePeriod.semester}
                  </span>
                </div>
              )}
              <div className="req-form-field">
                <label className="req-form-label">Academic Year</label>
                <input 
                  className="req-modal-input" 
                  type="text" 
                  placeholder="e.g. 2026-2027" 
                  value={newPeriod.academic_year} 
                  onChange={(e) => setNewPeriod({...newPeriod, academic_year: e.target.value})} 
                />
              </div>
              <div className="req-form-field">
                <label className="req-form-label">Semester</label>
                <select 
                  className="req-modal-input" 
                  value={newPeriod.semester}
                  onChange={(e) => setNewPeriod({...newPeriod, semester: e.target.value})}
                >
                  <option value="1st Semester">1st Semester</option>
                  <option value="2nd Semester">2nd Semester</option>
                  <option value="Summer">Summer</option>
                </select>
              </div>
            </div>
            <div className="req-modal-footer">
              <button 
                className="req-btn-save" 
                onClick={handleCreatePeriod} 
                disabled={periodLoading}
              >
                {periodLoading ? 'Creating...' : 'Start New Period'}
              </button>
              <button className="req-btn-cancel" onClick={() => setShowPeriodModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      </div>
      
      <ConfirmModal 
        isOpen={confirmRestoreState.isOpen}
        title="Notice"
        message="Are you sure you want to restore the selected requirement(s)?"
        onConfirm={executeRestore}
        onCancel={() => setConfirmRestoreState({ isOpen: false, ids: [] })}
      />
    </div>
  );
};

export default RequirementsPage;