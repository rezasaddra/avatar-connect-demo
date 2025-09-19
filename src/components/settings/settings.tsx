import { useState, useRef, useEffect } from 'react';
import { Mic, Square, CheckCircle, XCircle, Loader2, AlertCircle, Key, Languages } from 'lucide-react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { AZURE_SPEECH_SUPPORTED_LANGUAGES } from '@/lib/constants';

export function Settings() {
  // Microphone testing state
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [microphoneStatus, setMicrophoneStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [selectedTab, setSelectedTab] = useState<'microphone' | 'environment' | 'speech'>('microphone');
  const [availableMicrophones, setAvailableMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicrophoneId, setSelectedMicrophoneId] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Load available microphones on mount
  useEffect(() => {
    loadAvailableMicrophones();

    // Cleanup on unmount
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const loadAvailableMicrophones = async () => {
    try {
      // Request permission first to get device labels
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter((device) => device.kind === 'audioinput');

      setAvailableMicrophones(audioInputs);

      // Set default microphone if none selected
      if (audioInputs.length > 0 && !selectedMicrophoneId) {
        setSelectedMicrophoneId(audioInputs[0].deviceId);
      }
    } catch (error) {
      console.error('Failed to load microphones:', error);
    }
  };

  const startMicrophoneTest = async () => {
    try {
      setMicrophoneStatus('testing');
      setIsRecording(true);

      const constraints = {
        audio: selectedMicrophoneId ? { deviceId: selectedMicrophoneId } : true,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Create audio context for level monitoring
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyserRef.current = analyser;
      analyser.fftSize = 256;

      const microphone = audioContext.createMediaStreamSource(stream);
      microphone.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      // Monitor audio levels
      const monitorAudio = () => {
        if (analyser && isRecording) {
          analyser.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setAudioLevel(Math.round((average / 255) * 100));
          requestAnimationFrame(monitorAudio);
        }
      };

      monitorAudio();
      setMicrophoneStatus('success');
    } catch (error) {
      console.error('Microphone test failed:', error);
      setMicrophoneStatus('error');
      setIsRecording(false);
    }
  };

  const stopMicrophoneTest = () => {
    setIsRecording(false);
    setAudioLevel(0);
    setMicrophoneStatus('idle');

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'testing':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300" />;
    }
  };

  // Check environment variables from API endpoint
  const [envStatus, setEnvStatus] = useState<{ [key: string]: boolean }>({});
  const [envLoading, setEnvLoading] = useState(false);

  const checkEnvironmentVariables = async () => {
    setEnvLoading(true);
    try {
      const response = await fetch('/api/check-env');
      const data = await response.json();
      setEnvStatus(data);
    } catch (error) {
      console.error('Failed to check environment variables:', error);
    } finally {
      setEnvLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">System Settings</h1>
        <p className="text-muted-foreground mt-2">
          Test your microphone and verify environment configuration
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-muted p-1 rounded-lg">
        <button
          onClick={() => setSelectedTab('microphone')}
          className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
            selectedTab === 'microphone'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Mic className="h-4 w-4 inline mr-2" />
          Microphone Test
        </button>
        <button
          onClick={() => setSelectedTab('speech')}
          className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
            selectedTab === 'speech'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Languages className="h-4 w-4 inline mr-2" />
          Speech Recognition
        </button>
        <button
          onClick={() => setSelectedTab('environment')}
          className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
            selectedTab === 'environment'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Key className="h-4 w-4 inline mr-2" />
          Environment
        </button>
      </div>

      {/* Microphone Test Tab */}
      {selectedTab === 'microphone' && (
        <div className="space-y-6 p-6 border rounded-lg">
          <div className="text-center space-y-4">
            <h2 className="text-xl font-semibold">Microphone Testing</h2>
            <p className="text-sm text-muted-foreground">
              Test your microphone to ensure it's working properly for voice interactions
            </p>

            {/* Microphone Selection */}
            <div className="space-y-2 max-w-md mx-auto">
              <div className="flex items-center justify-between">
                <Label htmlFor="microphone-select">Select Microphone</Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={loadAvailableMicrophones}
                  disabled={isRecording}
                  className="text-xs"
                >
                  Refresh
                </Button>
              </div>
              <Select
                value={selectedMicrophoneId}
                onValueChange={setSelectedMicrophoneId}
                disabled={isRecording}
              >
                <SelectTrigger id="microphone-select">
                  <SelectValue placeholder="Choose a microphone..." />
                </SelectTrigger>
                <SelectContent>
                  {availableMicrophones.length > 0 ? (
                    availableMicrophones.map((microphone) => (
                      <SelectItem key={microphone.deviceId} value={microphone.deviceId}>
                        {microphone.label || `Microphone ${microphone.deviceId.slice(0, 8)}...`}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-microphones" disabled>
                      No microphones found
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-center space-x-4">
              <Button
                onClick={startMicrophoneTest}
                disabled={isRecording}
                variant={microphoneStatus === 'success' ? 'default' : 'outline'}
              >
                {microphoneStatus === 'testing' ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Mic className="h-4 w-4 mr-2" />
                )}
                Start Test
              </Button>

              <Button onClick={stopMicrophoneTest} disabled={!isRecording} variant="outline">
                <Square className="h-4 w-4 mr-2" />
                Stop Test
              </Button>
            </div>

            {/* Audio Level Meter */}
            {isRecording && (
              <div className="space-y-2">
                <Label>Audio Level: {audioLevel}%</Label>
                <div className="w-full max-w-md mx-auto bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-500 h-4 rounded-full transition-all duration-100"
                    style={{ width: `${Math.min(audioLevel, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Speak into your microphone to see the audio levels
                </p>
              </div>
            )}

            {/* Status */}
            <div className="flex items-center justify-center space-x-2">
              {getStatusIcon(microphoneStatus)}
              <span className="text-sm">
                {microphoneStatus === 'idle' && 'Ready to test'}
                {microphoneStatus === 'testing' && 'Testing microphone...'}
                {microphoneStatus === 'success' && 'Microphone working correctly'}
                {microphoneStatus === 'error' && 'Microphone test failed'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Speech Recognition Tab */}
      {selectedTab === 'speech' && (
        <div className="space-y-6 p-6 border rounded-lg">
          <div className="text-center space-y-4">
            <h2 className="text-xl font-semibold">Speech Recognition Configuration</h2>
            <p className="text-sm text-muted-foreground">
              Configure automatic language detection for speech recognition
            </p>

            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg space-y-3">
              <div className="flex items-center justify-center space-x-2">
                <Languages className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <span className="font-medium text-blue-800 dark:text-blue-200">Auto-Detection Enabled</span>
              </div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                The system automatically detects the language you're speaking from the supported languages
                below.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-medium">Supported Languages</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {AZURE_SPEECH_SUPPORTED_LANGUAGES.map((languageCode) => {
                  const languageNames: Record<string, string> = {
                    'en-US': 'English (US)',
                    'es-ES': 'Spanish (Spain)',
                    'fr-FR': 'French (France)',
                    'hi-IN': 'Hindi (India)',
                  };

                  return (
                    <div key={languageCode} className="p-3 text-center">
                      <Badge variant="outline" className="w-full">
                        {languageNames[languageCode] || languageCode}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="text-sm text-amber-800 dark:text-amber-200">
                  <p className="font-medium mb-1">Language Detection Limitations</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Maximum of 4 languages supported for auto-detection</li>
                    <li>Detection accuracy improves with longer speech samples</li>
                    <li>Similar languages may occasionally be confused</li>
                    <li>Background noise can affect detection accuracy</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Speech recognition automatically detects which of the above languages you're speaking.
                <br />
                This feature is enabled by default and requires no additional configuration.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Environment Variables Tab */}
      {selectedTab === 'environment' && (
        <div className="space-y-6 p-6 border rounded-lg">
          <div className="text-center space-y-4">
            <h2 className="text-xl font-semibold">Environment Variables</h2>
            <p className="text-sm text-muted-foreground">
              Check that all required API keys and configuration are properly set
            </p>

            <Button onClick={checkEnvironmentVariables} disabled={envLoading}>
              {envLoading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Key className="h-4 w-4 mr-2" />
              )}
              Check Environment
            </Button>
          </div>

          {Object.keys(envStatus).length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-center">Configuration Status</h3>

              <div className="grid gap-4">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                    Azure Speech API (Required)
                  </h4>
                  <div className="grid gap-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Azure Speech API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.AZURE_SPEECH_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <Badge variant={envStatus.AZURE_SPEECH_API_KEY ? 'default' : 'destructive'}>
                          {envStatus.AZURE_SPEECH_API_KEY ? 'Set' : 'Missing'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Azure Speech Region</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.AZURE_SPEECH_REGION ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <Badge variant={envStatus.AZURE_SPEECH_REGION ? 'default' : 'destructive'}>
                          {envStatus.AZURE_SPEECH_REGION ? 'Set' : 'Missing'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                    Azure OpenAI (Required for Chat)
                  </h4>
                  <div className="grid gap-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Azure OpenAI Endpoint</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.AZURE_OPENAI_ENDPOINT ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <Badge variant={envStatus.AZURE_OPENAI_ENDPOINT ? 'default' : 'destructive'}>
                          {envStatus.AZURE_OPENAI_ENDPOINT ? 'Set' : 'Missing'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Azure OpenAI API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.AZURE_OPENAI_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <Badge variant={envStatus.AZURE_OPENAI_API_KEY ? 'default' : 'destructive'}>
                          {envStatus.AZURE_OPENAI_API_KEY ? 'Set' : 'Missing'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Chat Deployment</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.AZURE_OPENAI_CHAT_DEPLOYMENT ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <Badge variant={envStatus.AZURE_OPENAI_CHAT_DEPLOYMENT ? 'default' : 'destructive'}>
                          {envStatus.AZURE_OPENAI_CHAT_DEPLOYMENT ? 'Set' : 'Missing'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                    Optional AI Providers
                  </h4>
                  <div className="grid gap-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">OpenAI API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.OPENAI_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-500" />
                        )}
                        <Badge variant={envStatus.OPENAI_API_KEY ? 'default' : 'secondary'}>
                          {envStatus.OPENAI_API_KEY ? 'Set' : 'Optional'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Anthropic API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.ANTHROPIC_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-500" />
                        )}
                        <Badge variant={envStatus.ANTHROPIC_API_KEY ? 'default' : 'secondary'}>
                          {envStatus.ANTHROPIC_API_KEY ? 'Set' : 'Optional'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Mistral API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.MISTRAL_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-500" />
                        )}
                        <Badge variant={envStatus.MISTRAL_API_KEY ? 'default' : 'secondary'}>
                          {envStatus.MISTRAL_API_KEY ? 'Set' : 'Optional'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">Groq API Key</span>
                      <div className="flex items-center space-x-2">
                        {envStatus.GROQ_API_KEY ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-yellow-500" />
                        )}
                        <Badge variant={envStatus.GROQ_API_KEY ? 'default' : 'secondary'}>
                          {envStatus.GROQ_API_KEY ? 'Set' : 'Optional'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="text-center space-y-2">
                  <h4 className="font-medium">Configuration Summary</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex flex-col items-center space-y-1">
                      <span className="text-muted-foreground">Required Keys</span>
                      <Badge
                        variant={
                          envStatus.AZURE_SPEECH_API_KEY &&
                          envStatus.AZURE_SPEECH_REGION &&
                          envStatus.AZURE_OPENAI_ENDPOINT &&
                          envStatus.AZURE_OPENAI_API_KEY &&
                          envStatus.AZURE_OPENAI_CHAT_DEPLOYMENT
                            ? 'default'
                            : 'destructive'
                        }
                      >
                        {envStatus.AZURE_SPEECH_API_KEY &&
                        envStatus.AZURE_SPEECH_REGION &&
                        envStatus.AZURE_OPENAI_ENDPOINT &&
                        envStatus.AZURE_OPENAI_API_KEY &&
                        envStatus.AZURE_OPENAI_CHAT_DEPLOYMENT
                          ? 'Complete'
                          : 'Incomplete'}
                      </Badge>
                    </div>
                    <div className="flex flex-col items-center space-y-1">
                      <span className="text-muted-foreground">Optional Keys</span>
                      <Badge variant="outline">
                        {
                          [
                            envStatus.OPENAI_API_KEY,
                            envStatus.ANTHROPIC_API_KEY,
                            envStatus.MISTRAL_API_KEY,
                            envStatus.GROQ_API_KEY,
                          ].filter(Boolean).length
                        }{' '}
                        / 4
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    All required Azure keys must be set for full functionality
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
