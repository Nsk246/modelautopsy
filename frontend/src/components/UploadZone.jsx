import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'

export default function UploadZone({ label, sublabel, onFile, file }) {
  const onDrop = useCallback(accepted => {
    if (accepted[0]) onFile(accepted[0])
  }, [onFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
  })

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-xl p-6 cursor-pointer text-center transition-all
        ${isDragActive  ? 'border-blue-500 bg-blue-950/30' : 'border-gray-700 hover:border-gray-500'}
        ${file          ? 'border-emerald-600 bg-emerald-950/20' : ''}
      `}
    >
      <input {...getInputProps()} />
      {file ? (
        <div>
          <div className="text-emerald-400 text-2xl mb-1">✓</div>
          <p className="text-emerald-300 text-sm font-medium">{file.name}</p>
          <p className="text-gray-500 text-xs mt-1">{(file.size / 1024).toFixed(1)} KB</p>
        </div>
      ) : (
        <div>
          <div className="text-gray-500 text-2xl mb-2">↑</div>
          <p className="text-gray-300 text-sm font-medium">{label}</p>
          <p className="text-gray-500 text-xs mt-1">{sublabel}</p>
        </div>
      )}
    </div>
  )
}
