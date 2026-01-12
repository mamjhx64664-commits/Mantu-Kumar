
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {Video} from '@google/genai';
import React, {useCallback, useEffect, useState} from 'react';
import ApiKeyDialog from './components/ApiKeyDialog';
import {CurvedArrowDownIcon} from './components/icons';
import LoadingIndicator from './components/LoadingIndicator';
import PromptForm from './components/PromptForm';
import VideoResult from './components/VideoResult';
import {generateVideo} from './services/geminiService';
import {
  AppState,
  GenerateVideoParams,
  GenerationMode,
  Resolution,
  VideoFile,
} from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastConfig, setLastConfig] = useState<GenerateVideoParams | null>(
    null,
  );
  const [lastVideoObject, setLastVideoObject] = useState<Video | null>(null);
  const [lastVideoBlob, setLastVideoBlob] = useState<Blob | null>(null);
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);
  const [initialFormValues, setInitialFormValues] =
    useState<GenerateVideoParams | null>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio) {
        try {
          if (!(await window.aistudio.hasSelectedApiKey())) {
            setShowApiKeyDialog(true);
          }
        } catch (error) {
          setShowApiKeyDialog(true);
        }
      }
    };
    checkApiKey();
  }, []);

  const handleGenerate = useCallback(async (params: GenerateVideoParams) => {
    if (window.aistudio) {
      try {
        if (!(await window.aistudio.hasSelectedApiKey())) {
          setShowApiKeyDialog(true);
          return;
        }
      } catch (error) {
        setShowApiKeyDialog(true);
        return;
      }
    }

    setAppState(AppState.LOADING);
    setErrorMessage(null);
    setLastConfig(params);
    setInitialFormValues(null);

    try {
      const {objectUrl, blob, video} = await generateVideo(params);
      setVideoUrl(objectUrl);
      setLastVideoBlob(blob);
      setLastVideoObject(video);
      setAppState(AppState.SUCCESS);
    } catch (error) {
      console.error('Video generation failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      let userFriendlyMessage = `Generation failed: ${errorMessage}`;
      let shouldOpenDialog = false;

      if (errorMessage.includes('Requested entity was not found.')) {
        userFriendlyMessage = 'Model not found. Please check your API key and project permissions.';
        shouldOpenDialog = true;
      } else if (errorMessage.includes('API_KEY_INVALID') || errorMessage.toLowerCase().includes('permission denied')) {
        shouldOpenDialog = true;
      }

      setErrorMessage(userFriendlyMessage);
      setAppState(AppState.ERROR);
      if (shouldOpenDialog) setShowApiKeyDialog(true);
    }
  }, []);

  const handleRetry = useCallback(() => {
    if (lastConfig) handleGenerate(lastConfig);
  }, [lastConfig, handleGenerate]);

  const handleApiKeyDialogContinue = async () => {
    setShowApiKeyDialog(false);
    if (window.aistudio) await window.aistudio.openSelectKey();
    if (appState === AppState.ERROR && lastConfig) handleRetry();
  };

  const handleNewVideo = useCallback(() => {
    setAppState(AppState.IDLE);
    setVideoUrl(null);
    setErrorMessage(null);
    setLastConfig(null);
    setLastVideoObject(null);
    setLastVideoBlob(null);
    setInitialFormValues(null);
  }, []);

  const handleTryAgainFromError = useCallback(() => {
    if (lastConfig) {
      setInitialFormValues(lastConfig);
      setAppState(AppState.IDLE);
      setErrorMessage(null);
    } else {
      handleNewVideo();
    }
  }, [lastConfig, handleNewVideo]);

  const handleExtend = useCallback(async () => {
    if (lastConfig && lastVideoBlob && lastVideoObject) {
      try {
        const file = new File([lastVideoBlob], 'last_video.mp4', { type: lastVideoBlob.type });
        const videoFile: VideoFile = {file, base64: ''};
        setInitialFormValues({
          ...lastConfig,
          mode: GenerationMode.EXTEND_VIDEO,
          prompt: '',
          inputVideo: videoFile,
          inputVideoObject: lastVideoObject,
          resolution: Resolution.P720,
          startFrame: null,
          endFrame: null,
          referenceImages: [],
          styleImage: null,
          isLooping: false,
        });
        setAppState(AppState.IDLE);
        setVideoUrl(null);
        setErrorMessage(null);
      } catch (error) {
        setErrorMessage('Failed to prepare extension.');
        setAppState(AppState.ERROR);
      }
    }
  }, [lastConfig, lastVideoBlob, lastVideoObject]);

  const renderError = (message: string) => (
    <div className="text-center bg-red-900/10 backdrop-blur-md border border-red-500/30 p-10 rounded-2xl shadow-2xl">
      <h2 className="text-3xl font-bold text-red-400 mb-4">Oops!</h2>
      <p className="text-red-300 max-w-md mx-auto">{message}</p>
      <button onClick={handleTryAgainFromError} className="mt-8 px-8 py-3 bg-red-500 hover:bg-red-600 rounded-full transition-all text-white font-bold shadow-lg shadow-red-500/20">
        Try Again
      </button>
    </div>
  );

  return (
    <div className="h-screen bg-aurora text-gray-200 flex flex-col font-sans overflow-hidden">
      {showApiKeyDialog && <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />}
      
      <header className="py-8 flex justify-center items-center px-8 relative z-10">
        <h1 className="text-5xl font-black tracking-tighter text-center bg-gradient-to-br from-indigo-300 via-purple-400 to-pink-500 bg-clip-text text-transparent drop-shadow-sm">
          VEO STUDIO
        </h1>
      </header>

      <main className="w-full max-w-4xl mx-auto flex-grow flex flex-col p-4 relative z-10">
        {appState === AppState.IDLE ? (
          <>
            <div className="flex-grow flex items-center justify-center">
              <div className="relative text-center animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <h2 className="text-4xl font-light text-gray-500/80 tracking-tight">
                  What's your vision?
                </h2>
                <CurvedArrowDownIcon className="absolute top-full left-1/2 -translate-x-1/2 mt-6 w-20 h-20 text-indigo-500/20" />
              </div>
            </div>
            <div className="pb-8">
              <PromptForm onGenerate={handleGenerate} initialValues={initialFormValues} />
            </div>
          </>
        ) : (
          <div className="flex-grow flex items-center justify-center py-10">
            {appState === AppState.LOADING && <LoadingIndicator />}
            {appState === AppState.SUCCESS && videoUrl && (
              <VideoResult
                videoUrl={videoUrl}
                onRetry={handleRetry}
                onNewVideo={handleNewVideo}
                onExtend={handleExtend}
                canExtend={lastConfig?.resolution === Resolution.P720}
              />
            )}
            {appState === AppState.ERROR && errorMessage && renderError(errorMessage)}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
