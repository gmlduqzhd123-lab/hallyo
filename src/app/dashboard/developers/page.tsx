'use client'

import { useState, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/utils/supabase/client'
import { Code2, Plus, Upload, Loader2, Video, Globe, Camera, Code, Mail, X, Users, PenTool } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/utils/error'
import { addDeveloper, updateDeveloper, deleteDeveloper } from '@/app/actions/developers'
import DeveloperNotes from './developer-notes'
import { photoSrc } from '@/lib/storage'
import DeveloperCards from './developer-cards'
import { type DeveloperData, isFeatured } from './profiles'

export default function DevelopersPage() {
  const [activeTab, setActiveTab] = useState<'intro' | 'notes'>('intro')
  const [isAdding, setIsAdding] = useState(false)
  const [editingDev, setEditingDev] = useState<DeveloperData | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const queryClient = useQueryClient()
  const supabase = createClient()

  const { data: userRole } = useQuery({
    queryKey: ['userRole'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return 'viewer'
      const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
      return data?.role || 'viewer'
    }
  })

  const { data: developers, isError, refetch } = useQuery({
    queryKey: ['developers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('developers')
        .select('*')
        .eq('is_deleted', false)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true })

      if (error) throw error
      return data as DeveloperData[]
    }
  })

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `developer_${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('photos')
        .upload(fileName, file, { upsert: false })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('photos').getPublicUrl(fileName)
      setPreviewUrl(data.publicUrl)
    } catch {
      toast.error('사진 업로드에 실패했습니다.')
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const fd = new FormData(e.currentTarget)
      const payload = {
        name: fd.get('name') as string,
        role: (fd.get('role') as string) || null,
        bio: (fd.get('bio') as string) || null,
        introduction: (fd.get('introduction') as string) || null,
        photo_url: previewUrl,
        youtube_url: (fd.get('youtube_url') as string) || null,
        blog_url: (fd.get('blog_url') as string) || null,
        instagram_url: (fd.get('instagram_url') as string) || null,
        github_url: (fd.get('github_url') as string) || null,
        email: (fd.get('email') as string) || null,
      }

      if (editingDev) {
        const result = await updateDeveloper(editingDev.id, payload)
        if (result.error) throw new Error(result.error)
        toast.success('개발자 정보가 수정되었습니다.')
      } else {
        const result = await addDeveloper(payload)
        if (result.error) throw new Error(result.error)
        toast.success('개발자가 등록되었습니다! 🎉')
      }

      setIsAdding(false)
      setEditingDev(null)
      setPreviewUrl(null)
      queryClient.invalidateQueries({ queryKey: ['developers'] })
    } catch (err) {
      toast.error(errorMessage(err, '오류가 발생했습니다.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditClick = (dev: DeveloperData) => {
    setEditingDev(dev)
    setIsAdding(false)
    setPreviewUrl(dev.photo_url)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (dev: DeveloperData) => {
    const linked = isFeatured(dev.name)
    if (!confirm(linked
      ? '등록한 약력과 연락처를 삭제하시겠습니까? 기본 소개와 앱 목록은 유지됩니다.'
      : '정말 이 개발자를 삭제하시겠습니까?')) return

    const result = await deleteDeveloper(dev.id)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(linked ? '등록한 상세 정보가 삭제되었습니다.' : '개발자가 삭제되었습니다.')
      queryClient.invalidateQueries({ queryKey: ['developers'] })
    }
  }

  const canEdit = userRole === 'admin' || userRole === 'developer'

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <h1 className="sr-only">개발 일지</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="panel grid flex-1 grid-cols-2 gap-1 p-1.5">
          <button type="button" aria-pressed={activeTab === 'intro'} onClick={() => setActiveTab('intro')}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm text-slate-600 hover:bg-slate-50 aria-pressed:bg-primary aria-pressed:text-white sm:text-base">
            <Users size={18} />개발자 소개
          </button>
          <button type="button" aria-pressed={activeTab === 'notes'} onClick={() => setActiveTab('notes')}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm text-slate-600 hover:bg-slate-50 aria-pressed:bg-primary aria-pressed:text-white sm:text-base">
            <PenTool size={18} />개발자 노트
          </button>
        </div>
        {activeTab === 'intro' && canEdit && (
          <button type="button" className="utility w-full text-primary sm:w-auto" aria-expanded={isAdding}
            onClick={() => { setIsAdding(!isAdding); setEditingDev(null); setPreviewUrl(null) }}>
            <Plus size={18} />개발자 등록
          </button>
        )}
      </div>

      {activeTab === 'intro' ? (
        <>
          {/* Add / Edit Form */}
          {(isAdding || editingDev) && canEdit && (
            <div className="bg-white p-4 sm:p-8 rounded-2xl shadow-sm border border-purple-100 animate-in fade-in slide-in-from-top-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                <Code2 className="w-32 h-32" />
              </div>

              <div className="flex justify-between items-center mb-6 relative z-10">
                <h2 className="text-lg sm:text-2xl font-black text-purple-900 flex items-center gap-2">
                  {editingDev ? '개발자 정보 수정' : '새로운 개발자 등록'} <Code2 className="w-6 h-6 text-purple-400" />
                </h2>
                <button aria-label="등록·수정 닫기" onClick={() => { setIsAdding(false); setEditingDev(null); setPreviewUrl(null) }} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form key={editingDev?.id ?? 'add'} onSubmit={handleSubmit} className="space-y-6 relative z-10">
                {(!editingDev || isFeatured(editingDev.name)) && (
                  <p className="text-sm leading-relaxed text-slate-600">
                    엽쌤(김희엽)과 찰떡쌤(달디단)의 등록 정보는 각 카드의 ‘상세 약력·연락처’에 표시됩니다.
                  </p>
                )}
                {/* Row 1: Photo + Basic Info */}
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Photo Upload */}
                  <div className="shrink-0">
                    <label className="text-sm font-bold text-purple-900 ml-1 mb-2 block">프로필 사진</label>
                    <div
                      className={`w-40 h-40 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${previewUrl ? 'border-purple-400 bg-purple-50/50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-purple-300'} overflow-hidden relative group`}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {uploadingImage ? (
                        <div className="flex flex-col items-center gap-2 text-purple-500">
                          <Loader2 className="w-8 h-8 animate-spin" />
                          <span className="text-xs font-bold">업로드 중...</span>
                        </div>
                      ) : previewUrl ? (
                        <>
                          <div className="absolute inset-0 bg-cover bg-center opacity-30 blur-md scale-110" style={{ backgroundImage: `url(${photoSrc(previewUrl)})` }}></div>
                          <img src={photoSrc(previewUrl)} alt="Preview" className="w-full h-full object-contain relative z-10" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20">
                            <span className="text-white font-bold text-sm bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-md">사진 변경</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-2 text-slate-400 group-hover:text-purple-500 transition-colors">
                            <Upload className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold text-slate-400 group-hover:text-purple-600 transition-colors">클릭하여 사진 선택</span>
                        </>
                      )}
                    </div>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                    {previewUrl && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); setPreviewUrl(null); }} className="mt-2 text-xs text-rose-500 font-bold hover:text-rose-600 px-3 py-1 bg-rose-50 rounded-lg transition-colors w-full text-center">
                        사진 제거
                      </button>
                    )}
                  </div>

                  {/* Name + Role */}
                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-purple-900 ml-1">이름 <span className="text-rose-500">*</span></label>
                        <input name="name" required defaultValue={editingDev?.name} className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:border-purple-400 focus:ring-4 focus:ring-purple-400/10 outline-none transition-all font-medium text-slate-700 bg-slate-50 focus:bg-white" placeholder="예: 홍길동" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-purple-900 ml-1">역할 / 직책</label>
                        <input name="role" defaultValue={editingDev?.role || ''} className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:border-purple-400 focus:ring-4 focus:ring-purple-400/10 outline-none transition-all font-medium text-slate-700 bg-slate-50 focus:bg-white" placeholder="예: 풀스택 개발자" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-purple-900 ml-1">한 줄 소개</label>
                      <input name="bio" defaultValue={editingDev?.bio || ''} className="w-full px-5 py-3.5 rounded-2xl border border-slate-200 focus:border-purple-400 focus:ring-4 focus:ring-purple-400/10 outline-none transition-all font-medium text-slate-700 bg-slate-50 focus:bg-white" placeholder="예: 수영을 사랑하는 개발자 🏊‍♂️" />
                    </div>
                  </div>
                </div>

                {/* Introduction */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-purple-900 ml-1">상세 소개 / 약력</label>
                  <textarea name="introduction" rows={4} defaultValue={editingDev?.introduction || ''} className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:border-purple-400 focus:ring-4 focus:ring-purple-400/10 outline-none transition-all font-medium text-slate-700 bg-slate-50 focus:bg-white resize-none" placeholder="개발자의 약력, 경력, 관심분야 등을 자유롭게 작성해주세요." />
                </div>

                {/* Social Links */}
                <div className="space-y-3">
                  <label className="text-sm font-bold text-purple-900 ml-1">소셜 링크</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200 focus-within:border-red-300 focus-within:ring-4 focus-within:ring-red-100 transition-all">
                      <Video className="w-5 h-5 text-red-500 shrink-0" />
                      <input name="youtube_url" defaultValue={editingDev?.youtube_url || ''} className="min-w-0 flex-1 bg-transparent outline-none font-medium text-slate-700 text-sm" placeholder="유튜브 채널 URL" />
                    </div>
                    <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200 focus-within:border-emerald-300 focus-within:ring-4 focus-within:ring-emerald-100 transition-all">
                      <Globe className="w-5 h-5 text-emerald-600 shrink-0" />
                      <input name="blog_url" defaultValue={editingDev?.blog_url || ''} className="min-w-0 flex-1 bg-transparent outline-none font-medium text-slate-700 text-sm" placeholder="블로그 URL" />
                    </div>
                    <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200 focus-within:border-pink-300 focus-within:ring-4 focus-within:ring-pink-100 transition-all">
                      <Camera className="w-5 h-5 text-pink-500 shrink-0" />
                      <input name="instagram_url" defaultValue={editingDev?.instagram_url || ''} className="min-w-0 flex-1 bg-transparent outline-none font-medium text-slate-700 text-sm" placeholder="인스타그램 URL" />
                    </div>
                    <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100 transition-all">
                      <Code className="w-5 h-5 text-slate-700 shrink-0" />
                      <input name="github_url" defaultValue={editingDev?.github_url || ''} className="min-w-0 flex-1 bg-transparent outline-none font-medium text-slate-700 text-sm" placeholder="GitHub URL" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-200 focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-100 transition-all max-w-md">
                    <Mail className="w-5 h-5 text-blue-500 shrink-0" />
                    <input name="email" type="email" defaultValue={editingDev?.email || ''} className="min-w-0 flex-1 bg-transparent outline-none font-medium text-slate-700 text-sm" placeholder="이메일 주소" />
                  </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => { setIsAdding(false); setEditingDev(null); setPreviewUrl(null) }} className="px-3 sm:px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors">
                    취소
                  </button>
                  <button type="submit" disabled={isSubmitting || uploadingImage} className="px-4 sm:px-8 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-purple-500 to-fuchsia-500 hover:from-purple-600 hover:to-fuchsia-600 shadow-md shadow-purple-500/20 transition-all disabled:opacity-50">
                    {isSubmitting ? '저장 중...' : editingDev ? '수정 내용 저장' : '개발자 등록'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {isError && (
            <p role="alert" className="text-center text-sm text-slate-600">
              등록된 추가 정보를 불러오지 못했습니다.{' '}
              <button type="button" className="text-primary underline" onClick={() => refetch()}>다시 시도</button>
            </p>
          )}
          <DeveloperCards developers={developers ?? []}
            controls={canEdit ? { onEdit: handleEditClick, onDelete: handleDelete } : undefined} />
        </>
      ) : (
        <DeveloperNotes userRole={userRole ?? 'viewer'} />
      )}
    </section>
  )
}
