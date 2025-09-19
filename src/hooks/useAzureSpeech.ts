import { useRef, useState } from 'react';
import { useAtom } from 'jotai';
import { debugAtom, isAvatarSpeakingAtom } from '@/lib/atoms';
import { AZURE_SPEECH_SUPPORTED_LANGUAGES } from '@/lib/constants';
import * as speechsdk from 'microsoft-cognitiveservices-speech-sdk';

// This hook manages Azure Speech TTS and STT for voice-only chat
export function useAzureSpeech(voiceName?: string) {
  const [speechToken, setSpeechToken] = useState<string | null>(null);
  const [speechRegion, setSpeechRegion] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [, setDebug] = useAtom(debugAtom);
  const [isAvatarSpeaking] = useAtom(isAvatarSpeakingAtom);
  const recognizerRef = useRef<speechsdk.SpeechRecognizer | null>(null);

  // Fetch speech token from API
  const fetchSpeechToken = async () => {
    try {
      setDebug('Fetching Azure Speech token...');
      const res = await fetch('/api/azure-speech/get-speech-token');
      const data = await res.json();
      setSpeechToken(data.token);
      setSpeechRegion(data.region);
      setDebug(`Azure Speech token acquired for region: ${data.region}`);
      return { token: data.token, region: data.region };
    } catch (error) {
      setDebug(`Error fetching speech token: ${error}`);
      throw error;
    }
  };

  // Start speech recognition (STT) with auto-language detection
  const startRecognition = async () => {
    try {
      // Don't start recording if avatar is currently speaking
      if (isAvatarSpeaking) {
        setDebug('Cannot start recording while avatar is speaking');
        return;
      }

      // If a recognizer is already running, stop it first
      if (recognizerRef.current) {
        recognizerRef.current.stopContinuousRecognitionAsync();
        recognizerRef.current = null;
      }

      setDebug('Initializing Azure Speech Recognition with auto-detection...');

      let currentToken = speechToken;
      let currentRegion = speechRegion;

      if (!currentToken || !currentRegion) {
        const tokenData = await fetchSpeechToken();
        currentToken = tokenData.token;
        currentRegion = tokenData.region;
      }

      if (!currentToken || !currentRegion) {
        throw new Error('Failed to acquire speech token');
      }

      // Create speech config with authorization token
      const speechConfig = speechsdk.SpeechConfig.fromAuthorizationToken(currentToken, currentRegion);
      // Enable continuous language identification
      speechConfig.setProperty(speechsdk.PropertyId.SpeechServiceConnection_LanguageIdMode, 'Continuous');

      // Set up supported languages for auto-detection (max 4 languages)
      const autoDetectSourceLanguageConfig = speechsdk.AutoDetectSourceLanguageConfig.fromLanguages(
        AZURE_SPEECH_SUPPORTED_LANGUAGES,
      );

      // Use the old working pattern from backup file - no audio config needed for auto-detection
      const recognizer = speechsdk.SpeechRecognizer.FromConfig(speechConfig, autoDetectSourceLanguageConfig);
      recognizerRef.current = recognizer;

      // Add event handlers for auto-detection and recognition
      recognizer.recognizing = (s, e) => {
        setDebug(`Recognizing: ${e.result.text}`);
      };

      recognizer.recognized = (s, e) => {
        console.log('[SpeechRecognizer] recognized event:', e);
        if (e.result.reason === speechsdk.ResultReason.RecognizedSpeech) {
          const text = e.result.text.trim();
          if (text && text.length > 0) {
            // Get detected language if available
            const detectedLanguage = e.result.properties?.getProperty(
              speechsdk.PropertyId.SpeechServiceConnection_RecoLanguage,
            );
            setRecognizedText(text);
            setDebug(`Recognized (${detectedLanguage || 'unknown'}): ${text}`);
            console.log('Recognized:', e.result.text);
            // Stop recognition after getting a meaningful result to process it
            setTimeout(() => {
              if (recognizerRef.current) {
                setIsRecording(false);
                recognizerRef.current.stopContinuousRecognitionAsync(() => {
                  recognizerRef.current = null; // Clear reference after stopping
                });
              }
            }, 100);
          }
        } else if (e.result.reason === speechsdk.ResultReason.NoMatch) {
          console.log('[SpeechRecognizer] NoMatch:', e.result);
          setDebug('No speech recognized');
        }
      };

      recognizer.canceled = (s, e) => {
        console.error('[SpeechRecognizer] canceled event:', e);
        setDebug(`Recognition canceled: ${e.reason}`);
        setIsRecording(false);
      };

      recognizer.sessionStarted = (s, e) => {
        console.log('[SpeechRecognizer] sessionStarted:', e);
        setDebug('Speech recognition session started');
      };

      recognizer.sessionStopped = (s, e) => {
        console.log('[SpeechRecognizer] sessionStopped:', e);
        setDebug('Speech recognition session stopped');
      };

      recognizer.speechStartDetected = (s, e) => {
        console.log('[SpeechRecognizer] speechStartDetected:', e);
        setDebug('Speech start detected');
      };

      recognizer.speechEndDetected = (s, e) => {
        console.log('[SpeechRecognizer] speechEndDetected:', e);
        setDebug('Speech end detected');
      };

      setIsRecording(true);
      recognizer.startContinuousRecognitionAsync(
        () => setDebug('Continuous recognition started'),
        (err) => {
          setDebug(`Error starting recognition: ${err}`);
          setIsRecording(false);
        },
      );
    } catch (error) {
      setDebug(`Error in startRecognition: ${error}`);
      setIsRecording(false);
    }
  };

  // Stop speech recognition
  const stopRecognition = () => {
    if (recognizerRef.current) {
      setDebug('Stopping speech recognition...');
      recognizerRef.current.stopContinuousRecognitionAsync(
        () => {
          setIsRecording(false);
          setDebug('Speech recognition stopped');
          recognizerRef.current = null; // Clear the reference
        },
        (err: any) => {
          setDebug(`Error stopping recognition: ${err}`);
          recognizerRef.current = null; // Clear the reference even on error
        },
      );
    }
  };

  // Speak text using Azure Speech TTS - returns a Promise
  const speakText = async (text: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      try {
        setDebug(`Speaking text: ${text.substring(0, 50)}...`);

        let currentToken = speechToken;
        let currentRegion = speechRegion;

        const speakWithToken = (token: string, region: string) => {
          const speechConfig = speechsdk.SpeechConfig.fromAuthorizationToken(token, region);
          speechConfig.speechSynthesisVoiceName = voiceName || 'en-US-AvaMultilingualNeural';
          const audioConfig = speechsdk.AudioConfig.fromDefaultSpeakerOutput();
          const synthesizer = new speechsdk.SpeechSynthesizer(speechConfig, audioConfig);

          synthesizer.speakTextAsync(
            text,
            (result) => {
              if (result.reason === speechsdk.ResultReason.SynthesizingAudioCompleted) {
                // Calculate audio duration and wait for playback to finish
                const audioData = result.audioData;
                const audioContext = new AudioContext();

                audioContext
                  .decodeAudioData(audioData.slice(0))
                  .then((buffer) => {
                    const duration = buffer.duration * 1000; // Convert to milliseconds

                    // Wait for the audio to finish playing, then resolve
                    setTimeout(() => {
                      setDebug('TTS playback finished');
                      synthesizer.close();
                      resolve();
                    }, duration + 100); // Add small buffer for safety
                  })
                  .catch(() => {
                    // Fallback if we can't decode audio
                    setTimeout(() => {
                      setDebug('TTS playback finished (fallback)');
                      synthesizer.close();
                      resolve();
                    }, text.length * 100); // Rough estimate: 100ms per character
                  });
              } else {
                setDebug(`TTS completed with reason: ${result.reason}`);
                synthesizer.close();
                resolve(); // Still resolve even if not "completed" status
              }
            },
            (error) => {
              setDebug(`TTS Error: ${error}`);
              synthesizer.close();
              reject(new Error(error));
            },
          );
        };

        if (!currentToken || !currentRegion) {
          fetchSpeechToken()
            .then((tokenData) => {
              speakWithToken(tokenData.token, tokenData.region);
            })
            .catch(reject);
        } else {
          speakWithToken(currentToken, currentRegion);
        }
      } catch (error) {
        setDebug(`Error in speakText: ${error}`);
        reject(error);
      }
    });
  };

  // Clear recognized text
  const clearRecognizedText = () => {
    setRecognizedText('');
  };

  return {
    isRecording,
    recognizedText,
    startRecognition,
    stopRecognition,
    speakText,
    fetchSpeechToken,
    speechToken,
    speechRegion,
    clearRecognizedText,
  };
}
