import React, {useEffect, useState} from 'react';
import {Copy, Check, FileCode2, FolderTree} from 'lucide-react';

export const SpringBootView: React.FC = () => {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/java-project/tree')
      .then((res) => res.json() as Promise<{files: string[]}>)
      .then((res) => {
        setFiles(res.files || []);
        const preferred =
          res.files?.find((f) => f === 'README.md') ||
          res.files?.find((f) => f === 'pom.xml') ||
          res.files?.[0] ||
          '';
        if (preferred) {
          setSelectedFile(preferred);
        }
      })
      .catch(() => setFiles([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFile) return;
    fetch(`/api/java-project/file?path=${encodeURIComponent(selectedFile)}`)
      .then((res) => res.json() as Promise<{content?: string}>)
      .then((res) => setContent(res.content ?? 'Unable to read file.'))
      .catch(() => setContent('Unable to read file.'));
  }, [selectedFile]);

  const handleCopy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Java 17 & Spring Boot Source Package
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete Maven, Spring Boot 3, Spring Security, JPA, MySQL, and Bootstrap 5 project files
          located in <span className="font-mono text-slate-800">medicare-hospital-management/</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* File Tree */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <FolderTree className="w-4 h-4 text-blue-700" />
            <span>Project Files ({files.length})</span>
          </div>
          <div className="p-2 overflow-y-auto flex-1 space-y-0.5">
            {loading ? (
              <p className="p-3 text-xs text-slate-500">Scanning Java workspace...</p>
            ) : (
              files.map((file) => {
                const active = file === selectedFile;
                return (
                  <button
                    key={file}
                    type="button"
                    onClick={() => setSelectedFile(file)}
                    className={`w-full text-left px-3 py-1.5 text-xs font-mono rounded-md transition-colors truncate ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                    title={file}
                  >
                    {file}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* File Viewer */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="font-mono text-xs font-medium text-slate-800 truncate">
                {selectedFile || 'Select a file'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!content}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-slate-800 bg-white overflow-auto flex-1 leading-relaxed whitespace-pre">
            {content}
          </pre>
        </div>
      </div>
    </div>
  );
};
