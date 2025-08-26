import React, { useState, useEffect } from 'react';
import { Database, Trash2, Search, Star, GitBranch, Calendar, ExternalLink, Filter } from 'lucide-react';
import axios from 'axios';

const DashboardPage = () => {
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const [filterKeyword, setFilterKeyword] = useState('');
  const [keywords, setKeywords] = useState([]);
  const [selectedKeyword, setSelectedKeyword] = useState('');

  useEffect(() => {
    fetchKeywords();
    fetchResults();
  }, []);

  useEffect(() => {
    fetchResults();
  }, [pagination.page, pagination.limit, selectedKeyword]);

  const fetchKeywords = async () => {
    try {
      const response = await axios.get('/api/keywords');
      setKeywords(response.data.keywords);
    } catch (error) {
      console.error('Error fetching keywords:', error);
    }
  };

  const fetchResults = async () => {
    setIsLoading(true);
    setError('');

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };

      if (selectedKeyword) {
        params.keyword = selectedKeyword;
      }

      const response = await axios.get('/api/results', { params });
      
      setResults(response.data.data);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching results:', error);
      setError('Failed to fetch results');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this result?')) {
      return;
    }

    try {
      await axios.delete(`/api/results/${id}`);
      fetchResults(); // Refresh the list
      fetchKeywords(); // Refresh keywords
    } catch (error) {
      console.error('Error deleting result:', error);
      setError('Failed to delete result');
    }
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleKeywordFilter = (keyword) => {
    setSelectedKeyword(keyword);
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const clearFilters = () => {
    setSelectedKeyword('');
    setFilterKeyword('');
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatNumber = (num) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div className="container">
      <div className="card">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-lg font-bold">Stored Results Dashboard</h1>
          <div className="flex items-center gap-2">
            <Database size={20} />
            <span className="text-muted">Total: {pagination.total} results</span>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Filter size={20} />
            Filters
          </h3>
          
          <div className="grid grid-2 gap-4">
            <div className="form-group">
              <label className="form-label">Filter by Keyword</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input"
                  value={filterKeyword}
                  onChange={(e) => setFilterKeyword(e.target.value)}
                  placeholder="Type to filter keywords..."
                />
                <button 
                  className="btn btn-secondary"
                  onClick={() => handleKeywordFilter(filterKeyword)}
                  disabled={!filterKeyword.trim()}
                >
                  <Search size={16} />
                  Filter
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Quick Keywords</label>
              <div className="flex flex-wrap gap-2">
                {keywords.slice(0, 5).map((keyword) => (
                  <button
                    key={keyword}
                    className={`badge ${selectedKeyword === keyword ? 'badge-primary' : ''}`}
                    onClick={() => handleKeywordFilter(keyword)}
                  >
                    {keyword}
                  </button>
                ))}
                {keywords.length > 5 && (
                  <span className="text-muted text-sm">+{keywords.length - 5} more</span>
                )}
              </div>
            </div>
          </div>

          {selectedKeyword && (
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm text-muted">Filtered by: {selectedKeyword}</span>
              <button 
                className="btn btn-secondary"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="loading">
            <div className="spinner"></div>
            <span className="ml-4">Loading results...</span>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-8">
            <Database size={48} className="mx-auto mb-4 text-muted" />
            <h3 className="text-lg font-bold mb-2">No results found</h3>
            <p className="text-muted">
              {selectedKeyword 
                ? `No results found for "${selectedKeyword}"`
                : 'No results stored yet. Try searching for some repositories first!'
              }
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-2">
              {results.map((result) => (
                <div key={result.id} className="card">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="badge badge-primary">{result.keyword}</span>
                        <span className="text-sm text-muted">
                          {formatDate(result.created_at)}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg mb-2">
                        <a 
                          href={result.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {result.repo_name}
                        </a>
                      </h3>
                      <p className="text-muted text-sm mb-2">
                        {result.description || 'No description available'}
                      </p>
                    </div>
                    <button 
                      className="btn btn-danger"
                      onClick={() => handleDelete(result.id)}
                      title="Delete this result"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm text-muted mb-4">
                    <div className="flex items-center gap-1">
                      <Star size={16} />
                      <span>{formatNumber(result.stars)}</span>
                    </div>
                    {result.language && (
                      <span className="badge">
                        {result.language}
                      </span>
                    )}
                    <span className="text-muted">by {result.owner}</span>
                  </div>

                  <a 
                    href={result.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-secondary w-full"
                  >
                    <ExternalLink size={16} />
                    View Repository
                  </a>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  Previous
                </button>
                
                {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={pagination.page === pageNum ? 'active' : ''}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.pages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
