import { useState, useMemo, useEffect } from 'react';
import { apiCall } from '../utils/api';

// Top-level component — must not be defined inside a render function
function FilterGroup({ title, options, selected, setSelected, field, countFor, toggleFilter }) {
  return (
    <div className="filter-group">
      <h4 className="filter-title">{title}</h4>
      <div className="filter-options">
        {options.map(opt => {
          const count = countFor(field, opt);
          const isChecked = selected.includes(opt);
          return (
            <label key={opt} className="filter-checkbox-label" style={{ opacity: count === 0 && !isChecked ? 0.4 : 1 }}>
              <input
                type="checkbox"
                className="filter-checkbox"
                checked={isChecked}
                onChange={() => toggleFilter(opt, selected, setSelected)}
              />
              <span style={{ flex: 1 }}>{opt}</span>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: '700',
                color: isChecked ? 'var(--primary)' : 'var(--text-muted)',
                background: isChecked ? 'rgba(255,107,0,0.12)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${isChecked ? 'rgba(255,107,0,0.3)' : 'var(--border-color)'}`,
                borderRadius: '10px',
                padding: '1px 7px',
                minWidth: '22px',
                textAlign: 'center'
              }}>
                {count}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default function JobSearch({ jobs, onStartInterview, fetchJobs, initialQuery = '' }) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedLocation, setSelectedLocation] = useState([]);
  const [selectedExperience, setSelectedExperience] = useState([]);
  const [selectedType, setSelectedType] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState([]);
  
  // Drawer state
  const [activeDrawerJob, setActiveDrawerJob] = useState(null);
  
  // Detect if user is recruiter
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const isRecruiter = user && user.role === 'recruiter';

  const handleDeleteJob = async (e, jobId) => {
    e.stopPropagation(); // Prevent opening the job drawer
    if (!window.confirm('Are you sure you want to delete this job listing?')) return;
    try {
      await apiCall(`/api/jobs/${jobId}`, {
        method: 'DELETE'
      });
      alert('Job listing deleted successfully.');
      if (fetchJobs) fetchJobs();
      if (activeDrawerJob && activeDrawerJob.id === jobId) {
        setActiveDrawerJob(null);
      }
    } catch (err) {
      alert(err.message || 'Unable to delete job.');
    }
  };

  // Pagination state — start on page 1; if no search, default view is fine
  const [currentPage, setCurrentPage] = useState(initialQuery ? 1 : 1);
  const itemsPerPage = 4;

  // Sync search query when initialQuery changes (user searches from landing page)
  useEffect(() => {
    if (initialQuery !== undefined) {
      setSearchQuery(initialQuery);
      setCurrentPage(1);
    }
  }, [initialQuery]);

  // Derive filter options dynamically from actual job data (with counts)
  const locationsList = useMemo(() => [...new Set(jobs.map(j => j.location).filter(Boolean))].sort(), [jobs]);
  const experienceList = useMemo(() => [...new Set(jobs.map(j => j.experience).filter(Boolean))], [jobs]);
  const typesList = useMemo(() => [...new Set(jobs.map(j => j.type).filter(Boolean))].sort(), [jobs]);
  const departmentsList = useMemo(() => [...new Set(jobs.map(j => j.department).filter(Boolean))].sort(), [jobs]);

  // Count jobs per filter option (only counting jobs that pass OTHER active filters)
  const countFor = (field, value) => jobs.filter(job => {
    const otherLocation = field === 'location' ? true : (selectedLocation.length === 0 || selectedLocation.includes(job.location));
    const otherExp = field === 'experience' ? true : (selectedExperience.length === 0 || selectedExperience.includes(job.experience));
    const otherType = field === 'type' ? true : (selectedType.length === 0 || selectedType.includes(job.type));
    const otherDept = field === 'department' ? true : (selectedDepartment.length === 0 || selectedDepartment.includes(job.department));
    const search = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                   job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                   job.description.toLowerCase().includes(searchQuery.toLowerCase());
    return job[field] === value && otherLocation && otherExp && otherType && otherDept && search;
  }).length;

  const hasActiveFilters = selectedLocation.length > 0 || selectedExperience.length > 0 ||
                           selectedType.length > 0 || selectedDepartment.length > 0;

  const clearAllFilters = () => {
    setSelectedLocation([]);
    setSelectedExperience([]);
    setSelectedType([]);
    setSelectedDepartment([]);
    setCurrentPage(1);
  };


  // Toggle filter selections
  const toggleFilter = (value, list, setList) => {
    if (list.includes(value)) {
      setList(list.filter(item => item !== value));
    } else {
      setList([...list, value]);
    }
    setCurrentPage(1); // Reset page on filter
  };

  // Filter logic
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            job.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesLocation = selectedLocation.length === 0 || selectedLocation.includes(job.location);
      const matchesExperience = selectedExperience.length === 0 || selectedExperience.includes(job.experience);
      const matchesType = selectedType.length === 0 || selectedType.includes(job.type);
      const matchesDepartment = selectedDepartment.length === 0 || selectedDepartment.includes(job.department);

      return matchesSearch && matchesLocation && matchesExperience && matchesType && matchesDepartment;
    });
  }, [jobs, searchQuery, selectedLocation, selectedExperience, selectedType, selectedDepartment]);

  // Paginated jobs
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredJobs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredJobs, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / itemsPerPage));

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '30px' }}>
      <div style={{ marginBottom: '28px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '900', color: '#ffffff' }}>Opportunities Board</h2>
        <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '4px', fontFamily: 'monospace' }}>user.reaidy.io/dashboard/opportunities</p>
      </div>
      <div className="job-search-layout">
        
        {/* FILTERS PANEL */}
        <aside className="filters-panel glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', background: 'var(--grad-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: 0 }}>
              Filter Jobs
              {hasActiveFilters && (
                <span style={{
                  marginLeft: '8px',
                  fontSize: '0.7rem',
                  background: 'var(--primary)',
                  color: '#fff',
                  borderRadius: '10px',
                  padding: '1px 7px',
                  WebkitTextFillColor: '#fff',
                  fontWeight: '700',
                  verticalAlign: 'middle'
                }}>
                  {selectedLocation.length + selectedExperience.length + selectedType.length + selectedDepartment.length}
                </span>
              )}
            </h3>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,107,0,0.4)',
                  color: 'var(--primary)',
                  borderRadius: '12px',
                  padding: '3px 10px',
                  fontSize: '0.72rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'var(--transition-fast)'
                }}
              >
                Clear All
              </button>
            )}
          </div>

          <FilterGroup title="Location"   options={locationsList}   selected={selectedLocation}   setSelected={setSelectedLocation}   field="location"   countFor={countFor} toggleFilter={toggleFilter} />
          <FilterGroup title="Department" options={departmentsList} selected={selectedDepartment} setSelected={setSelectedDepartment} field="department" countFor={countFor} toggleFilter={toggleFilter} />
          <FilterGroup title="Job Type"   options={typesList}       selected={selectedType}       setSelected={setSelectedType}       field="type"       countFor={countFor} toggleFilter={toggleFilter} />
          <FilterGroup title="Experience" options={experienceList}  selected={selectedExperience} setSelected={setSelectedExperience} field="experience" countFor={countFor} toggleFilter={toggleFilter} />
        </aside>

        {/* LISTINGS PANEL */}
        <main className="listings-wrapper">
          {/* Search bar */}
          <div className="search-bar-wrapper">
            <input 
              type="text" 
              className="search-input-field" 
              placeholder="Search roles, companies, keywords..." 
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            />
            <button className="btn btn-primary search-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              Search
            </button>
          </div>

          <div className="results-meta">
            <div>Showing {filteredJobs.length} active positions</div>
            <div style={{ color: 'var(--text-muted)' }}>Page {currentPage} of {totalPages}</div>
          </div>

          {/* Job listings */}
          <div className="job-listings-grid">
            {paginatedJobs.length > 0 ? (
              paginatedJobs.map(job => (
                <div 
                  key={job.id} 
                  className="job-card"
                  onClick={() => setActiveDrawerJob(job)}
                >
                  <div className="job-card-main">
                    <div className={`company-logo-mock ${job.id % 2 === 0 ? 'company-logo-alt' : ''}`}>
                      {job.company[0]}
                    </div>
                    <div className="job-info-wrapper">
                      <h3 className="job-card-title">{job.title}</h3>
                      <div className="company-name">{job.company}</div>
                      <div className="job-tags-row">
                        <span className="badge badge-primary">{job.location}</span>
                        <span className="badge badge-accent">{job.type}</span>
                        <span className="badge">{job.experience}</span>
                      </div>
                    </div>
                  </div>
                  <div className="job-card-actions">
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {isRecruiter && (
                        <button 
                          className="btn btn-outline" 
                          style={{ 
                            padding: '6px 14px', 
                            fontSize: '0.85rem', 
                            borderColor: '#ef4444', 
                            color: '#ef4444',
                            background: 'transparent',
                            cursor: 'pointer'
                          }}
                          onClick={(e) => handleDeleteJob(e, job.id)}
                        >
                          Delete
                        </button>
                      )}
                      <button className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="glass-card" style={{ textAlign: 'center', padding: '48px 40px', color: 'var(--text-secondary)' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" style={{ margin: '0 auto 16px', display: 'block' }}>
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <p style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                  No results for {searchQuery ? `"${searchQuery}"` : 'your filters'}
                </p>
                <p style={{ fontSize: '0.85rem', marginBottom: '20px' }}>
                  Try different keywords or adjust the filters on the left.
                </p>
                {searchQuery && (
                  <button
                    className="btn btn-outline"
                    style={{ fontSize: '0.85rem', padding: '8px 20px' }}
                    onClick={() => { setSearchQuery(''); setCurrentPage(1); }}
                  >
                    Clear Search
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination-container">
              <button 
                className={`pagination-btn ${currentPage === 1 ? 'disabled' : ''}`}
                onClick={() => currentPage > 1 && setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                &laquo;
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button 
                  key={page} 
                  className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button 
                className={`pagination-btn ${currentPage === totalPages ? 'disabled' : ''}`}
                onClick={() => currentPage < totalPages && setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                &raquo;
              </button>
            </div>
          )}
        </main>
      </div>

      {/* DETAILED JOB DRAWER */}
      <div 
        className={`drawer-backdrop ${activeDrawerJob ? 'open' : ''}`} 
        onClick={() => setActiveDrawerJob(null)}
      >
        {activeDrawerJob && (
          <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
            <button className="drawer-close-btn" onClick={() => setActiveDrawerJob(null)}>
              &times;
            </button>
            
            <div className="drawer-header">
              <div className="badge badge-primary" style={{ marginBottom: '12px' }}>{activeDrawerJob.department}</div>
              <h2 className="drawer-title">{activeDrawerJob.title}</h2>
              <div className="company-name" style={{ fontSize: '1.1rem' }}>{activeDrawerJob.company}</div>
            </div>

            <div className="drawer-info-grid">
              <div className="drawer-info-item">
                <span className="info-label">Location</span>
                <span className="info-value">{activeDrawerJob.location}</span>
              </div>
              <div className="drawer-info-item">
                <span className="info-label">Job Type</span>
                <span className="info-value">{activeDrawerJob.type}</span>
              </div>
              <div className="drawer-info-item">
                <span className="info-label">Experience</span>
                <span className="info-value">{activeDrawerJob.experience}</span>
              </div>
            </div>

            <div className="drawer-body">
              <div>
                <h3 className="drawer-section-title">Job Description</h3>
                <p className="drawer-body-text">{activeDrawerJob.description}</p>
              </div>

              <div>
                <h3 className="drawer-section-title">Key Responsibilities</h3>
                <ul className="drawer-body-text" style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeDrawerJob.responsibilities.map((resp, i) => (
                    <li key={i}>{resp}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="drawer-section-title">Skills & Requirements</h3>
                <div className="drawer-skills-list">
                  {activeDrawerJob.skills.map(skill => (
                    <span key={skill} className="badge badge-accent" style={{ textTransform: 'none' }}>{skill}</span>
                  ))}
                </div>
              </div>
            </div>

             <div className="drawer-footer">
              {isRecruiter && (
                <button 
                  className="btn btn-outline" 
                  style={{ 
                    borderColor: '#ef4444', 
                    color: '#ef4444', 
                    background: 'transparent',
                    cursor: 'pointer'
                  }}
                  onClick={(e) => handleDeleteJob(e, activeDrawerJob.id)}
                >
                  Delete Listing
                </button>
              )}
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                onClick={() => {
                  onStartInterview(activeDrawerJob);
                  setActiveDrawerJob(null);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
                </svg>
                Start AI Screening Interview
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => alert('Quick application processed with AI profile matching. Good luck!')}
              >
                Apply with AI Profile
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
