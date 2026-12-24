import React, {
    useContext,
    useEffect,
    useState,
    useMemo,
    lazy,
    Suspense
} from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'
import axios from 'axios'
import { toast } from 'react-toastify'

// Lazy load heavy component
const RelatedDoctors = lazy(() => import('../components/RelatedDoctors'))

const Appointment = () => {

    const { docId } = useParams()
    const navigate = useNavigate()

    const {
        doctors,
        currencySymbol,
        backendUrl,
        token,
        getDoctosData
    } = useContext(AppContext)

    const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
    const monthsOfYear = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

    // Deterministic doctor-specific weekly clinic schedules (2 days off per week)
    const weeklyOffPatterns = [
        [0, 6], // Mon-Fri
        [0, 3], // Wed & Sun off
        [0, 1], // Sun & Mon off
        [0, 2], // Sun & Tue off
        [0, 4], // Sun & Thu off
        [0, 5], // Sun & Fri off
        [1, 2], // Mon & Tue off
        [3, 6], // Wed & Sat off
        [2, 5], // Tue & Fri off
        [1, 4], // Mon & Thu off
    ]

    const getDoctorSchedule = (doctor) => {
        const seed = `${doctor._id || ''}-${doctor.name || ''}`
        let hash = 0
        for (let i = 0; i < seed.length; i++) {
            hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
        }
        return {
            startOffset: hash % 3, // 0, 1, or 2 days from today
            daysOff: weeklyOffPatterns[hash % weeklyOffPatterns.length],
        }
    }

    const [docSlots, setDocSlots] = useState([])
    const [slotIndex, setSlotIndex] = useState(0)
    const [slotTime, setSlotTime] = useState('')

    // Optimized doctor lookup 
    const docInfo = useMemo(() => {
        return doctors.find((doc) => doc._id === docId)
    }, [doctors, docId])

    const getAvailableSolts = async () => {

        const { startOffset, daysOff } = getDoctorSchedule(docInfo)
        const today = new Date()
        const generatedSlots = []
        let dayOffset = startOffset

        // Collect next 7 available clinic dates tailored to this doctor
        // Time slots remain consistent (10:00 AM - 8:30 PM, 30-min intervals)
        while (generatedSlots.length < 7 && dayOffset < 35) {

            let currentDate = new Date(today)
            currentDate.setDate(today.getDate() + dayOffset)
            dayOffset++

            if (daysOff.includes(currentDate.getDay())) {
                continue
            }

            let endTime = new Date(currentDate)
            endTime.setHours(21, 0, 0, 0)

            if (today.toDateString() === currentDate.toDateString()) {
                currentDate.setHours(currentDate.getHours() > 10 ? currentDate.getHours() + 1 : 10)
                currentDate.setMinutes(currentDate.getMinutes() > 30 ? 30 : 0)
                currentDate.setSeconds(0, 0)
            } else {
                currentDate.setHours(10, 0, 0, 0)
            }

            let timeSlots = []

            while (currentDate < endTime) {

                let formattedTime = currentDate.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                })

                let day = currentDate.getDate()
                let month = currentDate.getMonth() + 1
                let year = currentDate.getFullYear()

                const slotDate = `${day}_${month}_${year}`
                const bookedTimes = docInfo.slots_booked?.[slotDate] || []

                if (!bookedTimes.includes(formattedTime)) {
                    timeSlots.push({
                        datetime: new Date(currentDate),
                        time: formattedTime
                    })
                }

                currentDate.setMinutes(currentDate.getMinutes() + 30)
            }

            if (timeSlots.length > 0) {
                generatedSlots.push(timeSlots)
            }
        }

        setDocSlots(generatedSlots)
        setSlotIndex(0)
        setSlotTime('')
    }

    useEffect(() => {
        if (docInfo && docInfo.slots_booked) {
            getAvailableSolts()
        }
    }, [docInfo])

    const bookAppointment = async () => {

        if (!token) {
            toast.warning('Login to book appointment')
            return navigate('/login')
        }

        if (!docSlots[slotIndex]?.[0] || !slotTime) {
            toast.warning('Please select a date and time slot')
            return
        }

        const date = docSlots[slotIndex][0].datetime
        let day = date.getDate()
        let month = date.getMonth() + 1
        let year = date.getFullYear()

        const slotDate = `${day}_${month}_${year}`

        try {
            const { data } = await axios.post(
                backendUrl + '/api/user/book-appointment',
                { docId, slotDate, slotTime },
                { headers: { token } }
            )

            if (data.success) {
                toast.success(data.message)
                getDoctosData()
                navigate('/my-appointments')
            } else {
                toast.error(data.message)
            }

        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    return docInfo ? (
        <div>

            {/* ---------- Doctor Details ----------- */}
            <div className='flex flex-col sm:flex-row gap-4'>
                <div>
                    <img
                        className='bg-primary w-full sm:max-w-72 rounded-lg'
                        src={docInfo.image}
                        alt={docInfo.name}
                        loading="lazy"
                    />
                </div>

                <div className='flex-1 border border-[#ADADAD] rounded-lg p-8 py-7 bg-white mx-2 sm:mx-0 mt-[-80px] sm:mt-0'>
                    <p className='flex items-center gap-2 text-3xl font-medium text-gray-700'>
                        {docInfo.name}
                        <img className='w-5' src={assets.verified_icon} alt="" />
                    </p>

                    <div className='flex items-center gap-2 mt-1 text-gray-600'>
                        <p>{docInfo.degree} - {docInfo.speciality}</p>
                        <button className='py-0.5 px-2 border text-xs rounded-full'>
                            {docInfo.experience}
                        </button>
                    </div>

                    <div>
                        <p className='flex items-center gap-1 text-sm font-medium text-[#262626] mt-3'>
                            About <img className='w-3' src={assets.info_icon} alt="" />
                        </p>
                        <p className='text-sm text-gray-600 max-w-[700px] mt-1'>
                            {docInfo.about}
                        </p>
                    </div>

                    <p className='text-gray-600 font-medium mt-4'>
                        Appointment fee:{' '}
                        <span className='text-gray-800'>
                            {currencySymbol}{docInfo.fees}
                        </span>
                    </p>
                </div>
            </div>

            {/* Booking slots */}
            <div className='sm:ml-72 sm:pl-4 mt-8 font-medium text-[#565656]'>

                <p>Booking slots</p>
                <p className='text-xs font-normal text-gray-500 mt-1'>
                    Available dates for {docInfo.name}
                </p>

                <div className='flex gap-3 items-center w-full overflow-x-scroll mt-4'>
                    {docSlots.length > 0 && docSlots.map((item, index) => (
                        <div
                            key={index}
                            onClick={() => {
                                setSlotIndex(index)
                                setSlotTime('')
                            }}
                            className={`text-center py-5 min-w-16 rounded-full cursor-pointer transition-all
                            ${slotIndex === index ? 'bg-primary text-white shadow-sm' : 'border border-[#DDDDDD] hover:border-primary'}`}
                        >
                            <p className='text-xs'>{item[0] && daysOfWeek[item[0].datetime.getDay()]}</p>
                            <p className='text-lg leading-tight my-0.5'>{item[0] && item[0].datetime.getDate()}</p>
                            <p className={`text-[10px] ${slotIndex === index ? 'text-white/85' : 'text-gray-400'}`}>
                                {item[0] && monthsOfYear[item[0].datetime.getMonth()]}
                            </p>
                        </div>
                    ))}
                </div>

                <div className='flex items-center gap-3 w-full overflow-x-scroll mt-4'>
                    {docSlots.length > 0 && docSlots[slotIndex]?.map((item, index) => (
                        <p
                            key={index}
                            onClick={() => setSlotTime(item.time)}
                            className={`text-sm font-light flex-shrink-0 px-5 py-2 rounded-full cursor-pointer
                            ${item.time === slotTime
                                    ? 'bg-primary text-white'
                                    : 'text-[#949494] border border-[#B4B4B4]'}`}
                        >
                            {item.time.toLowerCase()}
                        </p>
                    ))}
                </div>

                <button
                    onClick={bookAppointment}
                    className='bg-primary text-white text-sm font-light px-20 py-3 rounded-full my-6'
                >
                    Book an appointment
                </button>
            </div>

            {/* Lazy loaded Related Doctors */}
            <Suspense fallback={<p className="text-center mt-10 text-gray-500">Loading related doctors...</p>}>
                <RelatedDoctors speciality={docInfo.speciality} docId={docId} />
            </Suspense>

        </div>
    ) : null
}

export default Appointment
