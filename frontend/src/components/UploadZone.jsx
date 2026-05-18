import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

export default function UploadZone({ label, sublabel, onFile, file }) {
  const onDrop = useCallback(accepted => { if (accepted[0]) onFile(accepted[0]) }, [onFile])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'] }, maxFiles: 1,
  })

  return (
    <div {...getRootProps()} className={`
      glass rounded-xl p-6 cursor-pointer text-center transition-all
      ${isDragActive ? 'border-indigo-500/60 bg-indigo-500/5' : 'hover:border-white/15'}
      ${file ? '!border-emerald-500/40 !bg-emerald-500/5' : ''}
    `}>
      <input {...getInputProps()} />
      {file ? (
        <div className="space-y-1">
          <div className="text-emerald-400 text-xl">✓</div>
          <p className="text-emerald-300 text-sm font-medium truncate">{file.name}</p>
          <p className="text-slate-600 text-xs">{(file.size / 1024).toFixed(1)} KB</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-slate-600 text-xl">↑</div>
          <p className="text-slate-300 text-sm font-medium">{label}</p>
          <p className="text-slate-600 text-xs">{sublabel}</p>
          <p className="text-slate-700 text-xs">CSV · drop or click</p>
        </div>
      )}
    </div>
  )
}
