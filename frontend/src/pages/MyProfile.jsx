import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'

const MyProfile = () => {

    const navigate = useNavigate()

    const [isEdit, setIsEdit] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [image, setImage] = useState(false)
    const [imagePreview, setImagePreview] = useState('')
    const [backupData, setBackupData] = useState(null)

    const { token, backendUrl, userData, setUserData, loadUserProfileData } = useContext(AppContext)

    useEffect(() => {
        if (!image) {
            setImagePreview('')
            return
        }
        const objectUrl = URL.createObjectURL(image)
        setImagePreview(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [image])

    const handleEditStart = () => {
        setBackupData({
            ...userData,
            address: {
                line1: userData.address?.line1 || '',
                line2: userData.address?.line2 || '',
            },
        })
        setIsEdit(true)
    }

    const handleCancelEdit = () => {
        if (backupData) {
            setUserData(backupData)
        }
        setImage(false)
        setIsEdit(false)
    }

    const updateUserProfileData = async () => {
        setIsSaving(true)
        try {
            const formData = new FormData()

            formData.append('name', userData.name || '')
            formData.append('phone', userData.phone || '')
            formData.append(
                'address',
                JSON.stringify({
                    line1: userData.address?.line1 || '',
                    line2: userData.address?.line2 || '',
                })
            )
            formData.append('gender', userData.gender || 'Not Selected')
            formData.append('dob', userData.dob || '')

            image && formData.append('image', image)

            const { data } = await axios.post(
                backendUrl + '/api/user/update-profile',
                formData,
                { headers: { token } }
            )

            if (data.success) {
                toast.success(data.message)
                await loadUserProfileData()
                setIsEdit(false)
                setImage(false)
                setBackupData(null)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        } finally {
            setIsSaving(false)
        }
    }

    const completionInfo = useMemo(() => {
        if (!userData) return { percent: 0, missing: [] }
        const checks = [
            { label: 'Profile photo', done: Boolean(userData.image) },
            { label: 'Full name', done: Boolean(userData.name?.trim()) },
            { label: 'Phone number', done: Boolean(userData.phone?.trim()) },
            {
                label: 'Address',
                done: Boolean(userData.address?.line1?.trim() || userData.address?.line2?.trim()),
            },
            {
                label: 'Gender',
                done: Boolean(userData.gender && userData.gender !== 'Not Selected'),
            },
            { label: 'Date of birth', done: Boolean(userData.dob?.trim()) },
        ]
        const doneCount = checks.filter((item) => item.done).length
        return {
            percent: Math.round((doneCount / checks.length) * 100),
            missing: checks.filter((item) => !item.done).map((item) => item.label),
        }
    }, [userData])

    const formattedDob = useMemo(() => {
        if (!userData?.dob) return 'Not provided'
        const parsed = new Date(userData.dob)
        if (Number.isNaN(parsed.getTime())) return userData.dob
        return parsed.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        })
    }, [userData?.dob])

    const age = useMemo(() => {
        if (!userData?.dob) return null
        const birth = new Date(userData.dob)
        if (Number.isNaN(birth.getTime())) return null
        const today = new Date()
        let years = today.getFullYear() - birth.getFullYear()
        const monthDiff = today.getMonth() - birth.getMonth()
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
            years--
        }
        return years >= 0 && years < 130 ? years : null
    }, [userData?.dob])

    if (!userData) {
        return (
            <div className='max-w-5xl mx-auto py-10 animate-pulse'>
                <div className='h-44 rounded-2xl bg-[#EAEFFF] mb-6' />
                <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                    <div className='lg:col-span-2 h-72 rounded-2xl bg-gray-100' />
                    <div className='h-72 rounded-2xl bg-gray-100' />
                </div>
            </div>
        )
    }

    return (
        <div className='max-w-5xl mx-auto py-6 sm:py-10 text-[#262626]'>
            {/* Page Breadcrumb / Title */}
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6'>
                <div>
                    <h1 className='text-2xl sm:text-3xl font-medium text-[#262626]'>My Profile</h1>
                    <p className='text-sm text-[#5C5C5C] mt-0.5'>
                        Manage your personal details and contact preferences for faster appointment booking.
                    </p>
                </div>
                {isEdit && (
                    <span className='inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full text-xs font-medium bg-[#EAEFFF] text-primary border border-[#C9D8FF]'>
                        <span className='w-1.5 h-1.5 rounded-full bg-primary' />
                        Editing Mode
                    </span>
                )}
            </div>

            {/* Profile Hero Card */}
            <div className='bg-white border border-[#C9D8FF] rounded-2xl overflow-hidden shadow-sm mb-6'>
                {/* Accent Banner */}
                <div className='h-24 sm:h-28 bg-gradient-to-r from-[#5F6FFF] via-[#7A88FF] to-[#B7C3FF] relative'>
                    <div className='absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_20%_20%,white_0%,transparent_45%),radial-gradient(circle_at_85%_60%,white_0%,transparent_40%)]' />
                </div>

                {/* Avatar + Identity + Actions */}
                <div className='px-6 sm:px-8 pb-6'>
                    <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-5 -mt-12 sm:-mt-14 relative z-10'>
                        <div className='flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5'>
                            {/* Avatar */}
                            {isEdit ? (
                                <label htmlFor='image' className='relative inline-block cursor-pointer group w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0'>
                                    <img
                                        className='w-full h-full object-cover rounded-2xl border-4 border-white shadow-md bg-[#EAEFFF] group-hover:brightness-90 transition-all'
                                        src={imagePreview || userData.image}
                                        alt={userData.name}
                                    />
                                    <div className='absolute inset-0 rounded-2xl flex items-center justify-center bg-black/35 opacity-90 group-hover:opacity-100 transition-opacity border-4 border-transparent'>
                                        <img
                                            className='w-8 h-8 object-contain brightness-200'
                                            src={assets.upload_icon}
                                            alt='Upload'
                                        />
                                    </div>
                                    <input
                                        onChange={(e) => e.target.files?.[0] && setImage(e.target.files[0])}
                                        type='file'
                                        id='image'
                                        accept='image/*'
                                        hidden
                                    />
                                </label>
                            ) : (
                                <div className='w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded-2xl border-4 border-white shadow-md bg-[#EAEFFF] overflow-hidden'>
                                    <img
                                        className='w-full h-full object-cover'
                                        src={userData.image}
                                        alt={userData.name}
                                    />
                                </div>
                            )}

                            {/* Name & Subtitle */}
                            <div className='pb-1'>
                                {isEdit ? (
                                    <input
                                        className='text-2xl sm:text-3xl font-medium text-[#262626] bg-[#F5F7FF] border border-[#C9D8FF] rounded-lg px-3 py-1 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 w-full max-w-xs'
                                        type='text'
                                        value={userData.name || ''}
                                        onChange={(e) =>
                                            setUserData((prev) => ({ ...prev, name: e.target.value }))
                                        }
                                        placeholder='Full name'
                                    />
                                ) : (
                                    <div className='flex flex-wrap items-center gap-2.5'>
                                        <h2 className='text-2xl sm:text-3xl font-medium text-[#262626]'>
                                            {userData.name}
                                        </h2>
                                        <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200'>
                                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-500' />
                                            Patient
                                        </span>
                                    </div>
                                )}
                                <p className='text-sm text-[#5C5C5C] mt-1 flex items-center gap-1.5'>
                                    <svg className='w-4 h-4 text-primary/80' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                        <path strokeLinecap='round' strokeLinejoin='round' d='M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75' />
                                    </svg>
                                    {userData.email}
                                </p>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className='flex items-center gap-2.5 pb-1'>
                            {isEdit ? (
                                <>
                                    <button
                                        onClick={handleCancelEdit}
                                        disabled={isSaving}
                                        className='px-5 py-2.5 rounded-full text-sm font-medium border border-gray-300 text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-60'
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={updateUserProfileData}
                                        disabled={isSaving}
                                        className='px-6 py-2.5 rounded-full text-sm font-medium bg-primary text-white hover:opacity-90 shadow-sm transition-all disabled:opacity-60 inline-flex items-center gap-2'
                                    >
                                        {isSaving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={handleEditStart}
                                    className='px-6 py-2.5 rounded-full text-sm font-medium bg-primary text-white hover:opacity-90 shadow-sm transition-all inline-flex items-center gap-2'
                                >
                                    <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                        <path strokeLinecap='round' strokeLinejoin='round' d='M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z' />
                                    </svg>
                                    Edit Profile
                                </button>
                            )}
                        </div>
                    </div>

                    {isEdit && (
                        <p className='text-xs text-[#5C5C5C] mt-3'>
                            Tip: Click on your profile photo to upload a new picture (JPG, PNG, or WebP).
                        </p>
                    )}
                </div>
            </div>

            {/* Main Content Grid */}
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                {/* Left Column: Contact & Basic Information */}
                <div className='lg:col-span-2 flex flex-col gap-6'>
                    {/* Contact Information Card */}
                    <section className='bg-white border border-[#E5E9FF] rounded-2xl p-6 shadow-sm'>
                        <div className='flex items-center gap-3 pb-4 border-b border-gray-100'>
                            <div className='w-9 h-9 rounded-xl bg-[#EAEFFF] text-primary flex items-center justify-center'>
                                <svg className='w-5 h-5' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                    <path strokeLinecap='round' strokeLinejoin='round' d='M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z' />
                                </svg>
                            </div>
                            <div>
                                <h3 className='text-base font-medium text-[#262626]'>Contact Information</h3>
                                <p className='text-xs text-[#5C5C5C]'>Used for appointment confirmations and updates</p>
                            </div>
                        </div>

                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5 text-sm'>
                            {/* Email */}
                            <div className='sm:col-span-2 bg-[#F8F9FF] rounded-xl p-4 border border-[#EAEFFF] flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                                <div>
                                    <p className='text-xs uppercase tracking-wide text-[#5C5C5C] font-medium'>Email Address</p>
                                    <p className='text-[#262626] font-medium mt-1'>{userData.email}</p>
                                </div>
                                <span className='inline-flex items-center gap-1 self-start sm:self-auto px-2.5 py-1 rounded-full text-xs bg-white text-[#5C5C5C] border border-[#C9D8FF]'>
                                    <svg className='w-3.5 h-3.5 text-primary' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
                                        <path strokeLinecap='round' strokeLinejoin='round' d='M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z' />
                                    </svg>
                                    Verified
                                </span>
                            </div>

                            {/* Phone */}
                            <div className='bg-[#F8F9FF] rounded-xl p-4 border border-[#EAEFFF]'>
                                <p className='text-xs uppercase tracking-wide text-[#5C5C5C] font-medium'>Phone Number</p>
                                {isEdit ? (
                                    <input
                                        className='mt-1.5 w-full bg-white border border-[#C9D8FF] rounded-lg px-3 py-2 text-sm text-[#262626] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
                                        type='text'
                                        onChange={(e) =>
                                            setUserData((prev) => ({ ...prev, phone: e.target.value }))
                                        }
                                        value={userData.phone || ''}
                                        placeholder='Enter phone number'
                                    />
                                ) : (
                                    <p className='text-[#262626] font-medium mt-1'>
                                        {userData.phone || 'Not provided'}
                                    </p>
                                )}
                            </div>

                            {/* Address */}
                            <div className='bg-[#F8F9FF] rounded-xl p-4 border border-[#EAEFFF]'>
                                <p className='text-xs uppercase tracking-wide text-[#5C5C5C] font-medium'>Address</p>
                                {isEdit ? (
                                    <div className='flex flex-col gap-2 mt-1.5'>
                                        <input
                                            className='w-full bg-white border border-[#C9D8FF] rounded-lg px-3 py-2 text-sm text-[#262626] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
                                            type='text'
                                            onChange={(e) =>
                                                setUserData((prev) => ({
                                                    ...prev,
                                                    address: { ...prev.address, line1: e.target.value },
                                                }))
                                            }
                                            value={userData.address?.line1 || ''}
                                            placeholder='Street / Address line 1'
                                        />
                                        <input
                                            className='w-full bg-white border border-[#C9D8FF] rounded-lg px-3 py-2 text-sm text-[#262626] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
                                            type='text'
                                            onChange={(e) =>
                                                setUserData((prev) => ({
                                                    ...prev,
                                                    address: { ...prev.address, line2: e.target.value },
                                                }))
                                            }
                                            value={userData.address?.line2 || ''}
                                            placeholder='City / State / Country'
                                        />
                                    </div>
                                ) : (
                                    <p className='text-[#262626] font-medium mt-1 leading-relaxed'>
                                        {userData.address?.line1 || userData.address?.line2 ? (
                                            <>
                                                {userData.address?.line1}
                                                {userData.address?.line1 && userData.address?.line2 && <br />}
                                                <span className='text-[#5C5C5C] font-normal'>{userData.address?.line2}</span>
                                            </>
                                        ) : (
                                            'Not provided'
                                        )}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Basic Information Card */}
                    <section className='bg-white border border-[#E5E9FF] rounded-2xl p-6 shadow-sm'>
                        <div className='flex items-center gap-3 pb-4 border-b border-gray-100'>
                            <div className='w-9 h-9 rounded-xl bg-[#EAEFFF] text-primary flex items-center justify-center'>
                                <svg className='w-5 h-5' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                    <path strokeLinecap='round' strokeLinejoin='round' d='M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z' />
                                </svg>
                            </div>
                            <div>
                                <h3 className='text-base font-medium text-[#262626]'>Basic Information</h3>
                                <p className='text-xs text-[#5C5C5C]'>Helps doctors tailor care and consultations</p>
                            </div>
                        </div>

                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5 text-sm'>
                            {/* Gender */}
                            <div className='bg-[#F8F9FF] rounded-xl p-4 border border-[#EAEFFF]'>
                                <p className='text-xs uppercase tracking-wide text-[#5C5C5C] font-medium'>Gender</p>
                                {isEdit ? (
                                    <select
                                        className='mt-1.5 w-full bg-white border border-[#C9D8FF] rounded-lg px-3 py-2 text-sm text-[#262626] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
                                        onChange={(e) =>
                                            setUserData((prev) => ({ ...prev, gender: e.target.value }))
                                        }
                                        value={userData.gender || 'Not Selected'}
                                    >
                                        <option value='Not Selected'>Not Selected</option>
                                        <option value='Male'>Male</option>
                                        <option value='Female'>Female</option>
                                        <option value='Other'>Other</option>
                                    </select>
                                ) : (
                                    <p className='text-[#262626] font-medium mt-1'>
                                        {userData.gender || 'Not Selected'}
                                    </p>
                                )}
                            </div>

                            {/* Date of Birth */}
                            <div className='bg-[#F8F9FF] rounded-xl p-4 border border-[#EAEFFF]'>
                                <p className='text-xs uppercase tracking-wide text-[#5C5C5C] font-medium'>Date of Birth</p>
                                {isEdit ? (
                                    <input
                                        className='mt-1.5 w-full bg-white border border-[#C9D8FF] rounded-lg px-3 py-2 text-sm text-[#262626] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
                                        type='date'
                                        onChange={(e) =>
                                            setUserData((prev) => ({ ...prev, dob: e.target.value }))
                                        }
                                        value={userData.dob || ''}
                                    />
                                ) : (
                                    <div className='flex items-center gap-2 mt-1'>
                                        <p className='text-[#262626] font-medium'>{formattedDob}</p>
                                        {age !== null && (
                                            <span className='px-2 py-0.5 rounded-full text-xs bg-white text-[#5C5C5C] border border-[#C9D8FF]'>
                                                {age} yrs
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right Sidebar: Health Portal Overview & Quick Actions */}
                <aside className='flex flex-col gap-6'>
                    {/* Profile Completion Card */}
                    <section className='bg-white border border-[#E5E9FF] rounded-2xl p-6 shadow-sm'>
                        <div className='flex items-center justify-between'>
                            <h3 className='text-base font-medium text-[#262626]'>Profile Strength</h3>
                            <span className='text-sm font-medium text-primary'>{completionInfo.percent}%</span>
                        </div>
                        <div className='w-full h-2.5 bg-[#EAEFFF] rounded-full overflow-hidden mt-3'>
                            <div
                                className='h-full bg-primary rounded-full transition-all duration-500'
                                style={{ width: `${completionInfo.percent}%` }}
                            />
                        </div>
                        <p className='text-xs text-[#5C5C5C] mt-3 leading-relaxed'>
                            {completionInfo.percent === 100
                                ? 'Your patient profile is complete and ready for seamless consultations.'
                                : `Add ${completionInfo.missing.slice(0, 2).join(', ')} to complete your profile.`}
                        </p>
                    </section>

                    {/* Quick Actions Card */}
                    <section className='bg-white border border-[#E5E9FF] rounded-2xl p-6 shadow-sm'>
                        <h3 className='text-base font-medium text-[#262626] mb-4'>Quick Actions</h3>
                        <div className='flex flex-col gap-3'>
                            <button
                                onClick={() => {
                                    navigate('/my-appointments')
                                    scrollTo(0, 0)
                                }}
                                className='w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[#EAEFFF] bg-[#F8F9FF] hover:border-primary/40 hover:bg-[#EAEFFF]/70 transition-all text-left'
                            >
                                <span className='flex items-center gap-3 text-sm font-medium text-[#262626]'>
                                    <span className='w-8 h-8 rounded-lg bg-white text-primary flex items-center justify-center border border-[#C9D8FF]'>
                                        <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                            <path strokeLinecap='round' strokeLinejoin='round' d='M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5' />
                                        </svg>
                                    </span>
                                    My Appointments
                                </span>
                                <svg className='w-4 h-4 text-[#5C5C5C]' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
                                    <path strokeLinecap='round' strokeLinejoin='round' d='M8.25 4.5l7.5 7.5-7.5 7.5' />
                                </svg>
                            </button>

                            <button
                                onClick={() => {
                                    navigate('/doctors')
                                    scrollTo(0, 0)
                                }}
                                className='w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[#EAEFFF] bg-[#F8F9FF] hover:border-primary/40 hover:bg-[#EAEFFF]/70 transition-all text-left'
                            >
                                <span className='flex items-center gap-3 text-sm font-medium text-[#262626]'>
                                    <span className='w-8 h-8 rounded-lg bg-white text-primary flex items-center justify-center border border-[#C9D8FF]'>
                                        <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                            <path strokeLinecap='round' strokeLinejoin='round' d='M12 4.5v15m7.5-7.5h-15' />
                                        </svg>
                                    </span>
                                    Book New Visit
                                </span>
                                <svg className='w-4 h-4 text-[#5C5C5C]' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='2'>
                                    <path strokeLinecap='round' strokeLinejoin='round' d='M8.25 4.5l7.5 7.5-7.5 7.5' />
                                </svg>
                            </button>
                        </div>
                    </section>

                    {/* Privacy Notice Card */}
                    <section className='bg-[#F5F7FF] border border-[#C9D8FF] rounded-2xl p-5'>
                        <div className='flex items-start gap-3'>
                            <div className='w-8 h-8 rounded-lg bg-white text-primary flex items-center justify-center flex-shrink-0 border border-[#C9D8FF]'>
                                <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth='1.8'>
                                    <path strokeLinecap='round' strokeLinejoin='round' d='M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z' />
                                </svg>
                            </div>
                            <div>
                                <p className='text-sm font-medium text-[#262626]'>Private & Secure</p>
                                <p className='text-xs text-[#5C5C5C] mt-1 leading-relaxed'>
                                    Your profile details are protected and only shared with healthcare professionals you book appointments with.
                                </p>
                            </div>
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    )
}

export default MyProfile
