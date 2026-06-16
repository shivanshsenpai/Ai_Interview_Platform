import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  UploadCloud, 
  FileText, 
  X, 
  Plus, 
  Save, 
  AlertCircle, 
  Loader2, 
  CheckCircle,
  RefreshCw,
  Mail,
  Phone,
  User,
  GraduationCap,
  Briefcase,
  FolderOpen
} from 'lucide-react';

interface SkillItem {
  id: number;
  skill_name: string;
}

interface ResumeDetails {
  id: number;
  file_name: string;
  parsed_name: string | null;
  parsed_email: string | null;
  parsed_phone: string | null;
  education: string | null;
  experience: string | null;
  projects: string | null;
  summary: string | null;
  skills: SkillItem[];
}

export const Resume: React.FC = () => {
  const { apiFetch } = useAuth();
  
  const [resume, setResume] = useState<ResumeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  
  // Skills management
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [savingSkills, setSavingSkills] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Toggle for uploader visibility
  const [showUploader, setShowUploader] = useState(false);

  useEffect(() => {
    fetchResume();
  }, []);

  const fetchResume = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch('/resume/me');
      setResume(data);
      setSkills(data.skills.map((s: SkillItem) => s.skill_name));
      setShowUploader(false);
    } catch (err: any) {
      console.error(err);
      if (err.message.includes("404") || err.message.includes("No resume profile found")) {
        setShowUploader(true);
      } else {
        setError(err.message || "Could not retrieve resume details.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    // Check file size
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File is too large. Maximum size is 5MB.");
      return;
    }
    
    // Check type
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      setUploadError("Invalid format. Only PDF and DOCX documents are accepted.");
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadError('');
    
    try {
      const response = await fetch('http://127.0.0.1:8000/api/resume/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || "Upload execution failed.");
      }

      const data = await response.json();
      setResume(data);
      setSkills(data.skills.map((s: SkillItem) => s.skill_name));
      setShowUploader(false);
    } catch (err: any) {
      console.error(err);
      setUploadError(err.message || "Failed to process and parse the file.");
    } finally {
      setUploading(false);
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSkill = newSkill.trim();
    if (cleanSkill && !skills.includes(cleanSkill)) {
      setSkills([...skills, cleanSkill]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleSaveSkills = async () => {
    setSavingSkills(true);
    setSaveSuccess(false);
    try {
      const data = await apiFetch('/resume/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skills })
      });
      setResume(data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError("Failed to sync updated skills array to database.");
    } finally {
      setSavingSkills(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-800 dark:text-slate-100">Resume Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage details parsed from your CV resume file.</p>
        </div>
        
        {!showUploader && resume && (
          <button
            onClick={() => setShowUploader(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 font-bold transition-all text-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Upload New Version
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Uploader View */}
      {showUploader ? (
        <div className="max-w-xl mx-auto">
          <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-6 shadow-sm">
              <UploadCloud className="w-8 h-8" />
            </div>
            
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Upload Your Resume</h3>
            <p className="text-xs text-slate-400 mt-1.5 font-medium max-w-sm">
              Support PDF or DOCX formats under 5MB. We automatically match skills and projects to optimize questions.
            </p>

            {uploadError && (
              <p className="text-xs font-semibold text-rose-500 mt-4 bg-rose-50 dark:bg-rose-950/20 py-2 px-4 rounded-xl border border-rose-200/50 dark:border-rose-900/30 inline-block">
                {uploadError}
              </p>
            )}

            <div className="mt-8 w-full max-w-xs">
              <label 
                className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md shadow-violet-500/10 transition-all cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Parsing File Contents...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    Choose File to Upload
                  </>
                )}
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".pdf,.docx" 
                  onChange={handleFileUpload} 
                  disabled={uploading}
                />
              </label>
            </div>

            {resume && (
              <button 
                onClick={() => setShowUploader(false)}
                className="mt-4 text-xs font-bold text-slate-500 hover:underline cursor-pointer"
              >
                Cancel and return
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Details Dashboard View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Metadata Cards & Skills Editor */}
          <div className="space-y-6">
            {/* Contact Details Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-5">Candidate Contact Details</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Full Name</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{resume?.parsed_name || "Not Specified"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Email Address</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{resume?.parsed_email || "Not Specified"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 flex items-center justify-center">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Phone Number</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{resume?.parsed_phone || "Not Specified"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Skills Tags Editor */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Extracted Skills</h3>
                <span className="text-xs font-bold text-slate-400">{skills.length} skills</span>
              </div>

              {/* Tag Grid */}
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto mb-5 p-1">
                {skills.map((skill, idx) => (
                  <span 
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/20 text-xs font-bold text-violet-600 dark:text-violet-400 border border-violet-100 dark:border-violet-900/40"
                  >
                    {skill}
                    <button 
                      onClick={() => handleRemoveSkill(skill)}
                      className="hover:text-rose-500 cursor-pointer text-slate-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add tag form */}
              <form onSubmit={handleAddSkill} className="flex gap-2 mb-6">
                <input 
                  type="text" 
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="e.g. Next.js"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 bg-transparent text-sm font-semibold transition-all"
                />
                <button 
                  type="submit"
                  className="p-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-all cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              {/* Save skills button */}
              <button
                onClick={handleSaveSkills}
                disabled={savingSkills}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md shadow-violet-500/10 cursor-pointer disabled:opacity-50"
              >
                {savingSkills ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving changes...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Skills Matrix
                  </>
                )}
              </button>

              {saveSuccess && (
                <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1.5 justify-center">
                  <CheckCircle className="w-4 h-4" />
                  Skills updated successfully!
                </div>
              )}
            </div>
          </div>

          {/* Core Parser Text Blocks */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary block */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-3">Extracted Bio Summary</h3>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl">
                {resume?.summary || "No parsed summary details available."}
              </p>
            </div>

            {/* Education block */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="w-5 h-5 text-violet-500" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Education Details</h3>
              </div>
              <pre className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl whitespace-pre-wrap font-sans">
                {resume?.education || "No education entries detected."}
              </pre>
            </div>

            {/* Experience block */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="w-5 h-5 text-violet-500" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Professional Experience</h3>
              </div>
              <pre className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl whitespace-pre-wrap font-sans">
                {resume?.experience || "No work experience details detected."}
              </pre>
            </div>

            {/* Projects block */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50">
              <div className="flex items-center gap-2 mb-4">
                <FolderOpen className="w-5 h-5 text-violet-500" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Key Projects</h3>
              </div>
              <pre className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl whitespace-pre-wrap font-sans">
                {resume?.projects || "No project logs detected."}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Resume;
