'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  MapPin, Clock, Camera, Sparkles, 
  History, Globe, Heart, Share2, Download, Play,
  ArrowRight, Landmark, Users, BookOpen
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

const timeMarkers = [
  { year: 1900, label: 'Turn of Century', event: 'Industrial Revolution peaks' },
  { year: 1920, label: 'Roaring Twenties', event: 'Post-WWI prosperity' },
  { year: 1940, label: 'World War II', event: 'Global conflict' },
  { year: 1960, label: 'Sixties', event: 'Cultural revolution' },
  { year: 1980, label: 'Eighties', event: 'Digital dawn' },
  { year: 2000, label: 'Millennium', event: 'Internet age begins' },
  { year: 2024, label: 'Present', event: 'AI revolution' },
]

const featuredDestinations = [
  { name: 'Paris, France', emoji: '🗼', description: 'City of Lights through the ages' },
  { name: 'Tokyo, Japan', emoji: '🏯', description: 'From Edo to neon metropolis' },
  { name: 'New York, USA', emoji: '🗽', description: 'The city that never sleeps' },
  { name: 'Rome, Italy', emoji: '🏛️', description: 'Eternal city, timeless stories' },
]

// Curated historical footage embeds (YouTube or archive.org). Key: "Location|Year" (year rounded to decade for matching).
const HISTORICAL_VIDEO_EMBEDS: Record<string, string> = {
  'Paris, France|1920': 'https://www.youtube.com/embed/h07dYo-etzw', // Paris in the 1920s
  'Paris, France|1930': 'https://www.youtube.com/embed/6SR52F1zMjY',
  'New York, USA|2000': 'https://www.youtube.com/embed/Ki2NNjZjtYE', // New York 1940s
  'New York, USA|1950': 'https://www.youtube.com/embed/OkT46C6Tqec',
  'Tokyo, Japan|1980': 'https://www.youtube.com/embed/mRlOBT2bL8s', // Tokyo 1980s
  'Rome, Italy|1960': 'https://www.youtube.com/embed/6SR52F1zMjY', // Era footage
}

function getHistoricalVideoEmbed(location: string, year: number): string | null {
  const decade = Math.floor(year / 10) * 10
  const key = `${location.trim()}|${decade}`
  return HISTORICAL_VIDEO_EMBEDS[key] ?? HISTORICAL_VIDEO_EMBEDS[`${location.trim()}|${year}`] ?? null
}

export default function TimeWalkAI() {
  const [location, setLocation] = useState('')
  const [selectedYear, setSelectedYear] = useState(1950)
  const [isGenerating, setIsGenerating] = useState(false)
  const [narrative, setNarrative] = useState('')
  const [sceneImage, setSceneImage] = useState('')
  const [journeyHistory, setJourneyHistory] = useState<Array<{location: string, year: number}>>([])
  const [showResults, setShowResults] = useState(false)
  const [savedJourneys, setSavedJourneys] = useState<Array<{ id: string; location: string; year: number; narrative: string; savedAt: string }>>([])
  const [familyPhotoUrl, setFamilyPhotoUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('timewalk-saved-journeys')
      if (raw) setSavedJourneys(JSON.parse(raw))
    } catch {
      setSavedJourneys([])
    }
  }, [])

  useEffect(() => {
    if (savedJourneys.length === 0) return
    try {
      localStorage.setItem('timewalk-saved-journeys', JSON.stringify(savedJourneys))
    } catch {
      // ignore
    }
  }, [savedJourneys])

  const handleSaveJourney = useCallback(() => {
    if (!location.trim() || !narrative) {
      toast.error('Generate a journey first, then save it.')
      return
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    setSavedJourneys(prev => [{
      id,
      location: location.trim(),
      year: selectedYear,
      narrative,
      savedAt: new Date().toISOString(),
    }, ...prev.slice(0, 19)])
    toast.success('Journey saved! Find it in Saved Journeys below.')
  }, [location, selectedYear, narrative])

  const handleShare = useCallback(async () => {
    const title = `TimeWalk: ${location} in ${selectedYear}`
    const text = narrative ? `${title}\n\n${narrative.slice(0, 200)}...` : title
    const url = typeof window !== 'undefined' ? window.location.href : ''
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title,
          text,
          url,
        })
        toast.success('Shared!')
      } else {
        await navigator.clipboard?.writeText(`${text}\n${url}`)
        toast.success('Link and text copied to clipboard!')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        toast.error('Sharing failed. Try copying the link manually.')
      }
    }
  }, [location, selectedYear, narrative])

  const handleAddFamilyPhoto = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const onFamilyPhotoChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    if (familyPhotoUrl) URL.revokeObjectURL(familyPhotoUrl)
    setFamilyPhotoUrl(URL.createObjectURL(file))
    toast.success('Family photo added to this journey.')
    e.target.value = ''
  }, [familyPhotoUrl])

  const handleTimeTravel = useCallback(async () => {
    if (!location.trim()) {
      toast.error('Please enter a location to explore')
      return
    }
    
    setIsGenerating(true)
    setShowResults(true)
    setNarrative('')
    setSceneImage('')
    
    try {
      const response = await fetch('/api/timewalk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: location.trim(),
          year: selectedYear,
          action: 'full',
        }),
      })
      
      const data = await response.json().catch(() => ({}))
      
      if (!response.ok) {
        const msg = data?.error || `Request failed (${response.status})`
        throw new Error(msg)
      }
      
      if (data.narrative) {
        setNarrative(data.narrative)
      }
      
      if (data.scene) {
        setSceneImage(`data:image/png;base64,${data.scene}`)
      }
      
      setJourneyHistory(prev => [
        { location: location.trim(), year: selectedYear },
        ...prev.slice(0, 4),
      ])
      
      toast.success(`Journey to ${location} in ${selectedYear} complete!`)
    } catch (error) {
      console.error('Time travel error:', error)
      const message = error instanceof Error ? error.message : 'Failed to generate time journey. Please try again.'
      toast.error(message)
    } finally {
      setIsGenerating(false)
    }
  }, [location, selectedYear])
  
  const getEraDescription = (year: number) => {
    if (year < 1914) return { era: 'Pre-War Era', color: 'bg-amber-500' }
    if (year < 1919) return { era: 'World War I', color: 'bg-gray-500' }
    if (year < 1939) return { era: 'Interwar Period', color: 'bg-blue-500' }
    if (year < 1946) return { era: 'World War II', color: 'bg-red-500' }
    if (year < 1960) return { era: 'Post-War Era', color: 'bg-green-500' }
    if (year < 1975) return { era: 'Vietnam War Era', color: 'bg-orange-500' }
    if (year < 1991) return { era: 'Cold War Era', color: 'bg-purple-500' }
    if (year < 2001) return { era: 'Post-Cold War Era', color: 'bg-cyan-500' }
    if (year < 2020) return { era: 'Digital Age', color: 'bg-indigo-500' }
    return { era: 'Modern Era', color: 'bg-pink-500' }
  }
  
  const currentEra = getEraDescription(selectedYear)
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
      </div>
      
      {/* Header */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <motion.div 
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              TimeWalk AI
            </span>
          </motion.div>
          
          <motion.div 
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Badge variant="outline" className="border-purple-400/30 text-purple-300">
              <Sparkles className="w-3 h-3 mr-1" />
              AI-Powered Tourism
            </Badge>
          </motion.div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <motion.section 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Badge className="mb-4 bg-purple-500/20 border-purple-400/30 text-purple-300">
              🏆 AINC&apos;26 Innovation Challenge
            </Badge>
          </motion.div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              Travel Through Time,
            </span>
            <br />
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Not Just Space
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-8">
            Experience any location across 120+ years of history. AI reconstructs historical scenes 
            and narrates the stories of what happened there.
          </p>
        </motion.section>
        
        {/* Time Travel Interface */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm mb-8">
            <CardContent className="p-6 md:p-8">
              {/* Location Input */}
              <div className="mb-8">
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Choose Your Destination
                </label>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-1">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <Input
                      placeholder="Enter any location: Paris, Tokyo, your grandmother's village..."
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="pl-12 h-14 bg-white/5 border-white/10 text-white placeholder:text-slate-500 text-lg"
                      onKeyDown={(e) => e.key === 'Enter' && handleTimeTravel()}
                    />
                  </div>
                  <Button
                    onClick={handleTimeTravel}
                    disabled={isGenerating}
                    className="h-14 px-8 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold text-lg"
                  >
                    {isGenerating ? (
                      <>
                        <motion.div
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 mr-2" />
                        Begin Journey
                      </>
                    )}
                  </Button>
                </div>
              </div>
              
              {/* Time Slider */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-slate-300">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Select Time Period
                  </label>
                  <div className="flex items-center gap-2">
                    <Badge className={`${currentEra.color} text-white`}>
                      {currentEra.era}
                    </Badge>
                    <span className="text-2xl font-bold text-white">{selectedYear}</span>
                  </div>
                </div>
                
                <div className="relative">
                  <Slider
                    value={[selectedYear]}
                    onValueChange={([value]) => setSelectedYear(value)}
                    min={1900}
                    max={2024}
                    step={1}
                    className="w-full"
                  />
                  
                  <div className="flex justify-between mt-2 px-1">
                    {timeMarkers.map((marker) => (
                      <button
                        key={marker.year}
                        onClick={() => setSelectedYear(marker.year)}
                        className={`text-xs transition-all ${
                          selectedYear === marker.year 
                            ? 'text-purple-400 font-semibold' 
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {marker.year}
                      </button>
                    ))}
                  </div>
                </div>
                
                <motion.div
                  key={selectedYear}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 bg-white/5 rounded-lg border border-white/5"
                >
                  <div className="flex items-center gap-2 text-slate-300">
                    <History className="w-4 h-4 text-purple-400" />
                    <span className="text-sm">
                      {timeMarkers.find(m => m.year === Math.max(...timeMarkers.filter(m => m.year <= selectedYear).map(m => m.year)))?.event || 'A moment in history'}
                    </span>
                  </div>
                </motion.div>
              </div>
              
              {/* Quick Destinations */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  <Landmark className="w-4 h-4 inline mr-2" />
                  Featured Destinations
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {featuredDestinations.map((dest) => (
                    <motion.button
                      key={dest.name}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setLocation(dest.name)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        location === dest.name
                          ? 'bg-purple-500/20 border-purple-400/50'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-2xl">{dest.emoji}</span>
                      <p className="font-medium text-white mt-2">{dest.name}</p>
                      <p className="text-xs text-slate-400">{dest.description}</p>
                    </motion.button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.section>
        
        {/* Results Section */}
        <AnimatePresence>
          {showResults && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="mb-8"
            >
              <div className="grid md:grid-cols-2 gap-6">
                {/* Historical Scene */}
                <Card className="bg-white/5 border-white/10 backdrop-blur-sm overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Camera className="w-5 h-5 text-purple-400" />
                      Historical Scene
                    </CardTitle>
                    <CardDescription>
                      AI reconstruction of {location || 'this location'} in {selectedYear}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-800">
                      {isGenerating ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <motion.div
                            className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full mb-4"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          />
                          <p className="text-slate-400">Reconstructing history...</p>
                        </div>
                      ) : (() => {
                        const videoEmbed = location ? getHistoricalVideoEmbed(location, selectedYear) : null
                        const fallbackMp4 = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                        if (sceneImage) {
                          return (
                            <motion.img
                              src={sceneImage}
                              alt={`Historical scene of ${location} in ${selectedYear}`}
                              className="w-full h-full object-cover"
                              initial={{ scale: 1.1, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.5 }}
                            />
                          )
                        }

                        if (videoEmbed) {
                          return (
                            <>
                              <iframe
                                src={videoEmbed}
                                title={`Historical footage of ${location} around ${selectedYear}`}
                                className="absolute inset-0 w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                              <video
                                src={fallbackMp4}
                                className="absolute inset-0 w-full h-full object-cover"
                                controls
                                playsInline
                                muted
                                aria-hidden
                                style={{ display: 'none' }}
                              />
                            </>
                          )
                        }

                        // no scene image and no embed -> show native fallback video
                        return (
                          <video
                            src={fallbackMp4}
                            className="absolute inset-0 w-full h-full object-cover"
                            controls
                            playsInline
                            muted={false}
                          />
                        )
                      })()}
                      
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-white font-semibold">{location}</p>
                            <p className="text-slate-300 text-sm">{selectedYear} • {currentEra.era}</p>
                          </div>
                          {sceneImage && (
                            <Button variant="secondary" size="sm" className="bg-white/10 hover:bg-white/20">
                              <Download className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Historical footage block removed (video now appears in the top Scene card) */}
                  </CardContent>
                </Card>

                {familyPhotoUrl && (
                  <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Camera className="w-5 h-5 text-cyan-400" />
                        Family Photo
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="relative aspect-video max-w-md rounded-lg overflow-hidden bg-slate-800">
                        <img src={familyPhotoUrl} alt="Your family photo" className="w-full h-full object-contain" />
                        <Button
                          variant="secondary"
                          size="sm"
                          className="absolute top-2 right-2 bg-black/50 hover:bg-black/70"
                          onClick={() => {
                            if (familyPhotoUrl) URL.revokeObjectURL(familyPhotoUrl)
                            setFamilyPhotoUrl(null)
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {/* Historical Narrative */}
                <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-pink-400" />
                      Historical Narrative
                    </CardTitle>
                    <CardDescription>
                      The story of what happened here
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[280px] overflow-y-auto pr-2">
                      {isGenerating ? (
                        <div className="flex flex-col items-center justify-center h-full">
                          <motion.div
                            className="w-12 h-12 border-4 border-pink-500/30 border-t-pink-500 rounded-full mb-4"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          />
                          <p className="text-slate-400">Weaving history...</p>
                        </div>
                      ) : narrative ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="prose prose-invert prose-sm"
                        >
                          <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                            {narrative}
                          </p>
                        </motion.div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center">
                            <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-2" />
                            <p className="text-slate-500">Narrative will appear here</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Action Buttons */}
              {!isGenerating && (narrative || sceneImage) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex flex-wrap justify-center gap-4 mt-6"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onFamilyPhotoChange}
                    aria-hidden
                  />
                  <Button variant="outline" className="border-white/20 text-white hover:bg-white/10" onClick={handleSaveJourney}>
                    <Heart className="w-4 h-4 mr-2" />
                    Save Journey
                  </Button>
                  <Button variant="outline" className="border-white/20 text-white hover:bg-white/10" onClick={handleShare}>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share Experience
                  </Button>
                  <Button variant="outline" className="border-white/20 text-white hover:bg-white/10" onClick={handleAddFamilyPhoto}>
                    <Camera className="w-4 h-4 mr-2" />
                    Add Family Photo
                  </Button>
                </motion.div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
        
        {/* Journey History */}
        {journeyHistory.length > 0 && (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-purple-400" />
              Recent Journeys
            </h3>
            <div className="flex flex-wrap gap-3">
              {journeyHistory.map((journey, index) => (
                <motion.button
                  key={`${journey.location}-${journey.year}-${index}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => {
                    setLocation(journey.location)
                    setSelectedYear(journey.year)
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 hover:bg-white/20 transition-all"
                >
                  <MapPin className="w-4 h-4 text-purple-400" />
                  <span>{journey.location}</span>
                  <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                    {journey.year}
                  </Badge>
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}

        {/* Saved Journeys */}
        {savedJourneys.length > 0 && (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Heart className="w-5 h-5 text-pink-400" />
              Saved Journeys
            </h3>
            <div className="flex flex-col gap-3">
              {savedJourneys.map((saved) => (
                <motion.div
                  key={saved.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-white">{saved.location}</span>
                      <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 shrink-0">
                        {saved.year}
                      </Badge>
                    </div>
                    <p className="text-slate-400 text-sm line-clamp-2">{saved.narrative}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white/80 hover:text-white"
                      onClick={() => {
                        setLocation(saved.location)
                        setSelectedYear(saved.year)
                        setShowResults(true)
                        setNarrative(saved.narrative)
                        setSceneImage('')
                      }}
                    >
                      Open
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400/80 hover:text-red-400"
                      onClick={() => {
                        setSavedJourneys(prev => prev.filter(j => j.id !== saved.id))
                        toast.success('Removed from saved.')
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}
        
        {/* Features Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid md:grid-cols-3 gap-6 mb-12"
        >
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm text-center">
            <CardContent className="pt-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-4">
                <Globe className="w-7 h-7 text-purple-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">Any Location</h3>
              <p className="text-sm text-slate-400">
                From major cities to your grandmother&apos;s village — explore the history of anywhere on Earth
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm text-center">
            <CardContent className="pt-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-7 h-7 text-pink-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">120+ Years of History</h3>
              <p className="text-sm text-slate-400">
                Travel from 1900 to present day. See how places transformed through wars, peace, and progress
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm text-center">
            <CardContent className="pt-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-4">
                <Users className="w-7 h-7 text-cyan-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">Personal Connection</h3>
              <p className="text-sm text-slate-400">
                Upload family photos and connect your personal history to the timeline of places
              </p>
            </CardContent>
          </Card>
        </motion.section>
        
        {/* Demo Call to Action */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="text-center"
        >
          <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-400/20 backdrop-blur-sm">
            <CardContent className="py-8">
              <h3 className="text-2xl font-bold text-white mb-3">
                Ready to Walk Through Time?
              </h3>
              <p className="text-slate-300 mb-6 max-w-xl mx-auto">
                Enter any location above and select a year to begin your journey through history.
                Experience the past come alive with AI-powered scenes and narratives.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button 
                  size="lg"
                  onClick={() => {
                    setLocation('Paris, France')
                    setSelectedYear(1920)
                  }}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  Try Paris 1920s
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button 
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    setLocation('Tokyo, Japan')
                    setSelectedYear(1980)
                  }}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Try Tokyo 1980s
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.section>
      </main>
      
      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <p className="text-slate-500 text-sm">
            TimeWalk AI — AI-Powered Tourism Innovation for AINC&apos;26
          </p>
          <p className="text-slate-600 text-xs mt-2">
            Experience the past. Understand the present. Shape the future.
          </p>
        </div>
      </footer>
    </div>
  )
}
