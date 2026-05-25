import React, { useState, useRef, useCallback } from 'react';
import { X, Upload, Image as ImageIcon, Trash2 } from 'lucide-react';
import { deleteImageFromAlbum, addImagesToAlbum, rearrangeAlbumImages } from '../data/mockStore';

const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = import.meta.env.VITE_ASSET_BASE_URL || '';
  if (base.startsWith('http://localhost') || base.startsWith('http://127.0.0.1')) {
    const resolvedBase = base.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname);
    return `${resolvedBase}${url}`;
  }
  return `${base}${url}`;
};

export default function EditAlbumModal({ album, vendor, pkg, onClose, onUpdate, setToast }) {
  // Existing images from DB
  const [existingImages, setExistingImages] = useState(album.images || []);
  // Images marked for deletion (IDs)
  const [deletedImageIds, setDeletedImageIds] = useState([]);
  
  // New files to be uploaded
  const [newFiles, setNewFiles] = useState([]); // { file, dataUrl, id: temporary }
  const [newCover, setNewCover] = useState(null); // { file, dataUrl }
  const [newBack, setNewBack] = useState(null); // { file, dataUrl }
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const backInputRef = useRef(null);

  const processFiles = (files) => {
    return Promise.all(files.map(file => new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve({ file, dataUrl: reader.result, id: `temp_${Date.now()}_${Math.random()}` });
      reader.readAsDataURL(file);
    })));
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const results = await processFiles(files);
    setNewFiles(prev => [...prev, ...results]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeExisting = (imgId) => {
    setDeletedImageIds(prev => [...prev, imgId]);
    setExistingImages(prev => prev.filter(img => img.id !== imgId));
  };

  const removeNew = (tempId) => {
    setNewFiles(prev => prev.filter(f => f.id !== tempId));
  };

  // Combined list for reordering
  // Items are either { isExisting: true, ...img } or { isNew: true, ...newFile }
  const [orderList, setOrderList] = useState([
    ...album.images.map(img => ({ isExisting: true, ...img }))
  ]);

  // Update orderList when existingImages or newFiles change
  React.useEffect(() => {
    const currentExistingIds = new Set(existingImages.map(i => i.id));
    const currentNewIds = new Set(newFiles.map(f => f.id));
    
    setOrderList(prev => {
      // Keep items that still exist
      const filtered = prev.filter(item => 
        (item.isExisting && currentExistingIds.has(item.id)) ||
        (item.isNew && currentNewIds.has(item.id))
      );
      
      // Find completely new items that aren't in orderList yet
      const prevIds = new Set(filtered.map(i => i.id));
      const newlyAdded = newFiles.filter(f => !prevIds.has(f.id)).map(f => ({ isNew: true, ...f }));
      
      return [...filtered, ...newlyAdded];
    });
  }, [existingImages, newFiles]);

  const moveItem = (index, direction) => {
    const newList = [...orderList];
    if (direction === -1 && index > 0) {
      [newList[index], newList[index - 1]] = [newList[index - 1], newList[index]];
    } else if (direction === 1 && index < newList.length - 1) {
      [newList[index], newList[index + 1]] = [newList[index + 1], newList[index]];
    }
    setOrderList(newList);
  };

  const handleSave = async () => {
    const finalPageCount = existingImages.length + newFiles.length;
    if (finalPageCount > pkg.maxPagesPerAlbum) {
      return setToast({ message: `Cannot exceed ${pkg.maxPagesPerAlbum} pages. You have ${finalPageCount}.`, type: "error" });
    }

    try {
      setUploading(true);

      // 1. Delete removed images
      for (const id of deletedImageIds) {
        await deleteImageFromAlbum(id).catch(console.error);
      }

      // 2. Upload new images and cover/back images
      let uploadedImagesMap = {}; // tempId -> real DB id
      if (newFiles.length > 0 || newCover || newBack) {
        const formData = new FormData();
        newFiles.forEach(nf => formData.append('images', nf.file));
        if (newCover) formData.append('coverImage', newCover.file);
        if (newBack) formData.append('backImage', newBack.file);
        
        const res = await addImagesToAlbum(album.pincode, formData);
        // The API returns newImages array. We match them by index (since order in formData matches array)
        if (res.newImages && newFiles.length > 0) {
          res.newImages.forEach((realImg, idx) => {
            uploadedImagesMap[newFiles[idx].id] = realImg.id;
          });
        }
      }

      // 3. Rearrange
      const finalOrderPayload = orderList.map((item, index) => {
        let realId = item.id;
        if (item.isNew) {
          realId = uploadedImagesMap[item.id];
        }
        return { id: realId, order: index };
      });

      await rearrangeAlbumImages(finalOrderPayload);

      setToast({ message: "Album updated successfully!", type: "success" });
      onUpdate(); // refresh data
      onClose();
    } catch (error) {
      setToast({ message: error.message || "Failed to update album.", type: "error" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)' }}>
      <div className="w-full max-w-4xl bg-slate-900 border border-white/10 rounded-2xl flex flex-col max-h-[90vh] overflow-hidden shadow-2xl relative">
        <div className="p-5 border-b border-white/5 flex justify-between items-center bg-slate-950/50">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            Edit Album: {album.customerName} <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">{album.pincode}</span>
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6 space-y-6">
          {/* Cover and Back Images */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Cover Image</label>
              <div 
                onClick={() => coverInputRef.current?.click()}
                className="relative rounded-xl border-2 border-dashed border-slate-700 hover:border-slate-500 overflow-hidden cursor-pointer h-32 flex items-center justify-center bg-slate-950/50 group"
              >
                {(newCover || album.coverImage) ? (
                  <>
                    <img src={newCover ? newCover.dataUrl : getImageUrl(album.coverImage)} alt="cover" className="w-full h-full object-cover opacity-80 group-hover:opacity-50 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="bg-slate-900/80 text-white text-[10px] px-3 py-1 rounded-full font-bold">Change Cover</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <ImageIcon className="w-6 h-6 text-slate-600 mx-auto mb-1" />
                    <p className="text-[10px] text-slate-500 font-bold">Upload Cover</p>
                  </div>
                )}
              </div>
              <input ref={coverInputRef} type="file" accept="image/*,application/pdf" onChange={async (e) => {
                const file = e.target.files[0];
                if (file) {
                  const res = await processFiles([file]);
                  setNewCover(res[0]);
                }
              }} className="hidden" />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Back Image</label>
              <div 
                onClick={() => backInputRef.current?.click()}
                className="relative rounded-xl border-2 border-dashed border-slate-700 hover:border-slate-500 overflow-hidden cursor-pointer h-32 flex items-center justify-center bg-slate-950/50 group"
              >
                {(newBack || album.backImage) ? (
                  <>
                    <img src={newBack ? newBack.dataUrl : getImageUrl(album.backImage)} alt="back" className="w-full h-full object-cover opacity-80 group-hover:opacity-50 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="bg-slate-900/80 text-white text-[10px] px-3 py-1 rounded-full font-bold">Change Back</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <ImageIcon className="w-6 h-6 text-slate-600 mx-auto mb-1" />
                    <p className="text-[10px] text-slate-500 font-bold">Upload Back</p>
                  </div>
                )}
              </div>
              <input ref={backInputRef} type="file" accept="image/*,application/pdf" onChange={async (e) => {
                const file = e.target.files[0];
                if (file) {
                  const res = await processFiles([file]);
                  setNewBack(res[0]);
                }
              }} className="hidden" />
            </div>
          </div>

          {/* Upload New Pages */}
          <div className="space-y-2">
             <label className="text-xs font-semibold text-slate-400 block flex items-center gap-1">
               <ImageIcon className="w-3.5 h-3.5" style={{ color: vendor.themeColor }} />
               Add More Pages <span className="text-slate-600">(Total allowed: {pkg.maxPagesPerAlbum})</span>
             </label>
             <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-xl p-6 text-center cursor-pointer transition-all bg-slate-950/50">
               <Upload className="w-6 h-6 text-slate-600 mx-auto mb-2" />
               <p className="text-xs text-slate-500">Click to browse and add more images</p>
             </div>
             <input ref={fileInputRef} type="file" accept="image/*,application/pdf" multiple onChange={handleFileSelect} className="hidden" />
          </div>

          {/* Rearrange Grid */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 block">Current Pages & Order (Drag or use arrows to rearrange)</label>
            {orderList.length === 0 ? (
              <p className="text-xs text-slate-600 italic">No images in this album.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {orderList.map((item, i) => (
                  <div key={item.id} className={`relative group rounded-lg overflow-hidden border ${item.isNew ? 'border-amber-500/50' : 'border-white/10'}`}>
                    <img src={item.isNew ? item.dataUrl : getImageUrl(item.url)} alt="page" className="w-full h-24 object-cover bg-slate-950" />
                    {item.isNew && <span className="absolute top-1 left-1 text-[8px] bg-amber-500 text-white px-1 py-0.5 rounded font-bold">NEW</span>}
                    <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                      <button type="button" onClick={() => item.isNew ? removeNew(item.id) : removeExisting(item.id)} className="p-1.5 rounded-full bg-red-500/80 hover:bg-red-500 text-white shadow-lg">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => moveItem(i, -1)} disabled={i === 0} className="p-1.5 rounded-full bg-slate-800 text-white disabled:opacity-30">{'<'}</button>
                        <button type="button" onClick={() => moveItem(i, 1)} disabled={i === orderList.length - 1} className="p-1.5 rounded-full bg-slate-800 text-white disabled:opacity-30">{'>'}</button>
                      </div>
                    </div>
                    <span className="absolute bottom-0 inset-x-0 text-center text-[9px] py-1 bg-black/80 text-slate-300 font-bold">
                      Page {i + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-5 border-t border-white/5 bg-slate-950/50 flex justify-end gap-3">
          <button onClick={onClose} disabled={uploading} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={uploading} className="px-6 py-2 rounded-xl text-xs font-bold text-white shadow-lg flex items-center gap-2" style={{ backgroundColor: vendor.themeColor }}>
            {uploading ? 'Saving...' : 'Save Album Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
