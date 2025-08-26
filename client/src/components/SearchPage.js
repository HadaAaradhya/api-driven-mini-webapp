import React, { useState } from 'react';
import { Search, Star, GitBranch, Calendar, ExternalLink, Loader } from 'lucide-react';
import axios from 'axios';

const SearchPage = () => {
  const [keyword, setKeyword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!keyword.trim()) {
      setError('Please enter a keyword to search');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');
    setResults([]);

    try {
      const response = await axios.post('/api/search', { keyword: keyword.trim() });
      
      setResults(response.data.data);
      setSuccess(`Found ${response.data.count} repositories for "${keyword}"`);
      
      // Clear the form
      setKeyword('');
      
    } catch (error) {
      console.error('Search error:', error);
      
      if (error.response?.status === 429) {
        setError('Rate limit exceeded. Please wait a moment and try again.');
      } else if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else {
        setError('Failed to search repositories. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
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
        <h1 className="text-center mb-8">Search GitHub Repositories</h1>
        
        <form onSubmit={handleSearch} className="mb-8">
          <div className="form-group">
            <label htmlFor="keyword" className="form-label">
              Enter a keyword to search for repositories:
            </label>
            <div className="flex gap-4">
              <input
                type="text"
                id="keyword"
                className="input"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g., react, python, machine-learning..."
                disabled={isLoading}
              />
              <button 
                type="submit" 
                className="btn"
                disabled={isLoading || !keyword.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search size={20} />
                    Search
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            {success}
          </div>
        )}

        {isLoading && (
          <div className="loading">
            <div className="spinner"></div>
            <span className="ml-4">Searching GitHub repositories...</span>
          </div>
        )}

        {results.length > 0 && (
          <div className="results-section">
            <h2 className="text-lg font-bold mb-4">Search Results</h2>
            <div className="grid grid-2">
              {results.map((repo) => (
                <div key={repo.id} className="card repo-card">
                                 <div className="flex justify-between items-start mb-4 gap-4">
                 <div className="flex-1 min-w-0">
                   <h3 className="font-bold text-lg mb-2">
                     <a 
                       href={repo.html_url} 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="text-primary hover:underline"
                     >
                       {repo.full_name}
                     </a>
                   </h3>
                   <p className="text-muted text-sm mb-2">
                     {repo.description || 'No description available'}
                   </p>
                 </div>
                 <a 
                   href={repo.html_url} 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="btn btn-secondary flex-shrink-0"
                 >
                   <ExternalLink size={16} />
                   View
                 </a>
               </div>

                                     <div className="flex flex-wrap gap-2 text-sm text-muted">
                     <div className="flex items-center gap-1">
                       <Star size={16} />
                       <span>{formatNumber(repo.stargazers_count)}</span>
                     </div>
                     <div className="flex items-center gap-1">
                       <GitBranch size={16} />
                       <span>{formatNumber(repo.forks_count)}</span>
                     </div>
                     {repo.language && (
                       <span className="badge badge-primary">
                         {repo.language}
                       </span>
                     )}
                     <div className="flex items-center gap-1">
                       <Calendar size={16} />
                       <span>Updated {formatDate(repo.updated_at)}</span>
                     </div>
                   </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2 text-sm">
                      <img 
                        src={repo.owner.avatar_url} 
                        alt={repo.owner.login}
                        className="w-6 h-6 rounded-full"
                      />
                      <span className="text-muted">by {repo.owner.login}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
