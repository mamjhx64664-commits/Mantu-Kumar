
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {Video} from '@google/genai';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AspectRatio,
  GenerateVideoParams,
  GenerationMode,
  ImageFile,
  Resolution,
  VeoModel,
  VideoFile,
} from '../types';
import {enhancePrompt} from '../services/geminiService';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  FilmIcon,
  FramesModeIcon,
  PlusIcon,
  RectangleStackIcon,
  ReferencesModeIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  TextModeIcon,
  TvIcon,
  XMarkIcon,
  WandIcon,
} from './icons';

const aspectRatioDisplayNames: Record<AspectRatio, string> = {
  [AspectRatio.LANDSCAPE]: 'Landscape (16:9)',
  [AspectRatio.PORTRAIT]: 'Portrait (9:16)',
};

const modeIcons: Record<GenerationMode, React.ReactNode> = {
  [GenerationMode.TEXT_TO_VIDEO]: <TextModeIcon className="w-5 h-5" />,
  [GenerationMode.FRAMES_TO_VIDEO]: <FramesModeIcon className="w-5 h-5" />,
  [GenerationMode.REFERENCES_TO_VIDEO]: (
    <ReferencesModeIcon className="w-5 h-5" />
  ),
  [GenerationMode.EXTEND_VIDEO]: <FilmIcon className="w-5 h-5" />,
};

const EXAMPLES = [
  {
    label: "🐒 Monkey Vlogger",
    prompt: "A snowy mountain region, charon taraf barf hi barf. Ek cute aur funny bandar winter jacket, muffler aur cap pehne hue hai. Uske haath mein vlogging camera ya tripod hai. Peeche barf gir rahi hai, thand ka mahaul hai. Bandar camera ki taraf dekh kar YouTube vlogger jaise expressions ke saath bol raha hai. Cartoon / 3D animated style, bright colors, cinematic lighting, fun mood.",
    model: VeoModel.VEO_FAST,
    aspect: AspectRatio.LANDSCAPE
  },
  {
    label: "🏎️ Cyberpunk Race",
    prompt: "A neon-lit cyberpunk city street at night during a heavy rainstorm. A futuristic sleek chrome car speeds through glowing puddles, creating vibrant reflections. Volumetric fog, 4K, cinematic motion blur.",
    model: VeoModel.VEO,
    aspect: AspectRatio.LANDSCAPE
  },
  {
    label: "🌋 Lava Dragon",
    prompt: "A majestic obsidian dragon emerging from a bubbling lava lake inside a dark volcanic cavern. Glowing orange embers float in the air. High fantasy style, detailed scales, epic lighting.",
    model: VeoModel.VEO_FAST,
    aspect: AspectRatio.PORTRAIT
  }
];

const fileToBase64 = <T extends {file: File; base64: string}>(
  file: File,
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      if (base64) {
        resolve({file, base64} as T);
      } else {
        reject(new Error('Failed to read file as base64.'));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};
const fileToImageFile = (file: File): Promise<ImageFile> =>
  fileToBase64<ImageFile>(file);
const fileToVideoFile = (file: File): Promise<VideoFile> =>
  fileToBase64<VideoFile>(file);

const CustomSelect: React.FC<{
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  icon: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
}> = ({label, value, onChange, icon, children, disabled = false}) => (
  <div>
    <label
      className={`text-xs block mb-1.5 font-medium ${
        disabled ? 'text-gray-500' : 'text-gray-400'
      }`}>
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
        {icon}
      </div>
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full bg-[#1f1f1f]/80 border border-gray-600 rounded-lg pl-10 pr-8 py-2.5 appearance-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-700/50 disabled:border-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-all">
        {children}
      </select>
      <ChevronDownIcon
        className={`w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
          disabled ? 'text-gray-600' : 'text-gray-400'
        }`}
      />
    </div>
  </div>
);

const ImageUpload: React.FC<{
  onSelect: (image: ImageFile) => void;
  onRemove?: () => void;
  image?: ImageFile | null;
  label: React.ReactNode;
}> = ({onSelect, onRemove, image, label}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const imageFile = await fileToImageFile(file);
        onSelect(imageFile);
      } catch (error) {
        console.error('Error converting file:', error);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  if (image) {
    return (
      <div className="relative w-28 h-20 group">
        <img
          src={URL.createObjectURL(image.file)}
          alt="preview"
          className="w-full h-full object-cover rounded-lg shadow-md border border-gray-600"
        />
        <button
          type="button"
          onClick={onRemove}
          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-110"
          aria-label="Remove image">
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="w-28 h-20 bg-gray-700/30 hover:bg-gray-700/50 border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-white transition-all group">
      <PlusIcon className="w-6 h-6 group-hover:scale-110 transition-transform" />
      <span className="text-[10px] uppercase tracking-wider mt-1">{label}</span>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
    </button>
  );
};

const VideoUpload: React.FC<{
  onSelect: (video: VideoFile) => void;
  onRemove?: () => void;
  video?: VideoFile | null;
  label: React.ReactNode;
}> = ({onSelect, onRemove, video, label}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const videoFile = await fileToVideoFile(file);
        onSelect(videoFile);
      } catch (error) {
        console.error('Error converting file:', error);
      }
    }
  };

  if (video) {
    return (
      <div className="relative w-48 h-28 group">
        <video
          src={URL.createObjectURL(video.file)}
          muted
          loop
          className="w-full h-full object-cover rounded-lg shadow-md border border-gray-600"
        />
        <button
          type="button"
          onClick={onRemove}
          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-110"
          aria-label="Remove video">
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="w-48 h-28 bg-gray-700/30 hover:bg-gray-700/50 border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-white transition-all group text-center">
      <PlusIcon className="w-6 h-6 group-hover:scale-110 transition-transform" />
      <span className="text-[10px] uppercase tracking-wider mt-1 px-2">{label}</span>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        accept="video/*"
        className="hidden"
      />
    </button>
  );
};

interface PromptFormProps {
  onGenerate: (params: GenerateVideoParams) => void;
  initialValues?: GenerateVideoParams | null;
}

const PromptForm: React.FC<PromptFormProps> = ({
  onGenerate,
  initialValues,
}) => {
  const [prompt, setPrompt] = useState(initialValues?.prompt ?? '');
  const [model, setModel] = useState<VeoModel>(
    initialValues?.model ?? VeoModel.VEO_FAST,
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(
    initialValues?.aspectRatio ?? AspectRatio.LANDSCAPE,
  );
  const [resolution, setResolution] = useState<Resolution>(
    initialValues?.resolution ?? Resolution.P720,
  );
  const [generationMode, setGenerationMode] = useState<GenerationMode>(
    initialValues?.mode ?? GenerationMode.TEXT_TO_VIDEO,
  );
  const [startFrame, setStartFrame] = useState<ImageFile | null>(
    initialValues?.startFrame ?? null,
  );
  const [endFrame, setEndFrame] = useState<ImageFile | null>(
    initialValues?.endFrame ?? null,
  );
  const [referenceImages, setReferenceImages] = useState<ImageFile[]>(
    initialValues?.referenceImages ?? [],
  );
  const [styleImage, setStyleImage] = useState<ImageFile | null>(
    initialValues?.styleImage ?? null,
  );
  const [inputVideo, setInputVideo] = useState<VideoFile | null>(
    initialValues?.inputVideo ?? null,
  );
  const [inputVideoObject, setInputVideoObject] = useState<Video | null>(
    initialValues?.inputVideoObject ?? null,
  );
  const [isLooping, setIsLooping] = useState(initialValues?.isLooping ?? false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isModeSelectorOpen, setIsModeSelectorOpen] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modeSelectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialValues) {
      setPrompt(initialValues.prompt ?? '');
      setModel(initialValues.model ?? VeoModel.VEO_FAST);
      setAspectRatio(initialValues.aspectRatio ?? AspectRatio.LANDSCAPE);
      setResolution(initialValues.resolution ?? Resolution.P720);
      setGenerationMode(initialValues.mode ?? GenerationMode.TEXT_TO_VIDEO);
      setStartFrame(initialValues.startFrame ?? null);
      setEndFrame(initialValues.endFrame ?? null);
      setReferenceImages(initialValues.referenceImages ?? []);
      setStyleImage(initialValues.styleImage ?? null);
      setInputVideo(initialValues.inputVideo ?? null);
      setInputVideoObject(initialValues.inputVideoObject ?? null);
      setIsLooping(initialValues.isLooping ?? false);
    }
  }, [initialValues]);

  useEffect(() => {
    if (generationMode === GenerationMode.REFERENCES_TO_VIDEO) {
      setModel(VeoModel.VEO);
      setAspectRatio(AspectRatio.LANDSCAPE);
      setResolution(Resolution.P720);
    } else if (generationMode === GenerationMode.EXTEND_VIDEO) {
      setResolution(Resolution.P720);
    }
  }, [generationMode]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [prompt]);

  const handleEnhance = async () => {
    if (!prompt.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
      const enhanced = await enhancePrompt(prompt);
      setPrompt(enhanced);
    } catch (e) {
      console.error("Enhancement failed", e);
    } finally {
      setIsEnhancing(false);
    }
  };

  const selectExample = (ex: typeof EXAMPLES[0]) => {
    setPrompt(ex.prompt);
    setModel(ex.model);
    setAspectRatio(ex.aspect);
    setGenerationMode(GenerationMode.TEXT_TO_VIDEO);
  };

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      onGenerate({
        prompt,
        model,
        aspectRatio,
        resolution,
        mode: generationMode,
        startFrame,
        endFrame,
        referenceImages,
        styleImage,
        inputVideo,
        inputVideoObject,
        isLooping,
      });
    },
    [prompt, model, aspectRatio, resolution, generationMode, startFrame, endFrame, referenceImages, styleImage, inputVideo, inputVideoObject, onGenerate, isLooping],
  );

  const handleSelectMode = (mode: GenerationMode) => {
    setGenerationMode(mode);
    setIsModeSelectorOpen(false);
    setStartFrame(null);
    setEndFrame(null);
    setReferenceImages([]);
    setStyleImage(null);
    setInputVideo(null);
    setInputVideoObject(null);
    setIsLooping(false);
  };

  const promptPlaceholder = {
    [GenerationMode.TEXT_TO_VIDEO]: 'Describe the video you want to create...',
    [GenerationMode.FRAMES_TO_VIDEO]: 'Describe motion between frames (optional)...',
    [GenerationMode.REFERENCES_TO_VIDEO]: 'Describe a video using references...',
    [GenerationMode.EXTEND_VIDEO]: 'Describe what happens next (optional)...',
  }[generationMode];

  const selectableModes = [
    GenerationMode.TEXT_TO_VIDEO,
    GenerationMode.FRAMES_TO_VIDEO,
    GenerationMode.REFERENCES_TO_VIDEO,
  ];

  const renderMediaUploads = () => {
    if (generationMode === GenerationMode.FRAMES_TO_VIDEO) {
      return (
        <div className="mb-4 p-4 bg-gray-900/40 backdrop-blur-md rounded-xl border border-white/10 flex flex-col items-center justify-center gap-4">
          <div className="flex items-center justify-center gap-4">
            <ImageUpload label="Start Frame" image={startFrame} onSelect={setStartFrame} onRemove={() => { setStartFrame(null); setIsLooping(false); }} />
            {!isLooping && <ImageUpload label="End Frame" image={endFrame} onSelect={setEndFrame} onRemove={() => setEndFrame(null)} />}
          </div>
          {startFrame && !endFrame && (
            <div className="flex items-center bg-white/5 px-4 py-2 rounded-full border border-white/10">
              <input id="loop-video-checkbox" type="checkbox" checked={isLooping} onChange={(e) => setIsLooping(e.target.checked)} className="w-4 h-4 text-indigo-500 bg-gray-800 border-gray-700 rounded focus:ring-indigo-500 cursor-pointer" />
              <label htmlFor="loop-video-checkbox" className="ml-2 text-xs font-medium text-gray-400 cursor-pointer">Loop Video</label>
            </div>
          )}
        </div>
      );
    }
    if (generationMode === GenerationMode.REFERENCES_TO_VIDEO) {
      return (
        <div className="mb-4 p-4 bg-gray-900/40 backdrop-blur-md rounded-xl border border-white/10 flex flex-wrap items-center justify-center gap-3">
          {referenceImages.map((img, index) => (
            <ImageUpload key={index} image={img} label="" onSelect={() => {}} onRemove={() => setReferenceImages((imgs) => imgs.filter((_, i) => i !== index))} />
          ))}
          {referenceImages.length < 3 && <ImageUpload label="Reference" onSelect={(img) => setReferenceImages((imgs) => [...imgs, img])} />}
        </div>
      );
    }
    if (generationMode === GenerationMode.EXTEND_VIDEO) {
      return (
        <div className="mb-4 p-4 bg-gray-900/40 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-center gap-4">
          <VideoUpload label={<>Input Video<br/><span className="text-[9px] opacity-60">(720p Only)</span></>} video={inputVideo} onSelect={setInputVideo} onRemove={() => { setInputVideo(null); setInputVideoObject(null); }} />
        </div>
      );
    }
    return null;
  };

  const isSubmitDisabled = !prompt.trim() && generationMode === GenerationMode.TEXT_TO_VIDEO;

  return (
    <div className="relative w-full">
      {isSettingsOpen && (
        <div className="absolute bottom-full left-0 right-0 mb-4 p-5 bg-gray-900/90 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl z-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <CustomSelect label="Model" value={model} onChange={(e) => setModel(e.target.value as VeoModel)} icon={<SparklesIcon className="w-5 h-5 text-indigo-400" />} disabled={generationMode === GenerationMode.REFERENCES_TO_VIDEO}>
              {Object.values(VeoModel).map((mv) => <option key={mv} value={mv}>{mv}</option>)}
            </CustomSelect>
            <CustomSelect label="Aspect Ratio" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} icon={<RectangleStackIcon className="w-5 h-5 text-purple-400" />} disabled={generationMode === GenerationMode.REFERENCES_TO_VIDEO || generationMode === GenerationMode.EXTEND_VIDEO}>
              {Object.entries(aspectRatioDisplayNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </CustomSelect>
            <CustomSelect label="Resolution" value={resolution} onChange={(e) => setResolution(e.target.value as Resolution)} icon={<TvIcon className="w-5 h-5 text-pink-400" />} disabled={generationMode === GenerationMode.REFERENCES_TO_VIDEO || generationMode === GenerationMode.EXTEND_VIDEO}>
              <option value={Resolution.P720}>720p (Extendable)</option>
              <option value={Resolution.P1080}>1080p</option>
            </CustomSelect>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full">
        {renderMediaUploads()}
        
        <div className="flex items-end gap-3 bg-gray-900/60 backdrop-blur-lg border border-white/10 rounded-[2rem] p-3 shadow-xl focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all">
          <div className="relative" ref={modeSelectorRef}>
            <button type="button" onClick={() => setIsModeSelectorOpen(!isModeSelectorOpen)} className="flex shrink-0 items-center gap-2 px-4 py-3 rounded-full hover:bg-white/5 text-gray-300 transition-colors">
              {modeIcons[generationMode]}
              <span className="font-semibold text-xs uppercase tracking-widest hidden sm:inline">{generationMode}</span>
            </button>
            {isModeSelectorOpen && (
              <div className="absolute bottom-full left-0 mb-3 w-56 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-30">
                {selectableModes.map((mode) => (
                  <button key={mode} type="button" onClick={() => handleSelectMode(mode)} className={`w-full text-left flex items-center gap-3 p-4 hover:bg-white/5 transition-colors ${generationMode === mode ? 'text-indigo-400 bg-indigo-500/10' : 'text-gray-400'}`}>
                    {modeIcons[mode]}
                    <span className="text-xs font-bold uppercase tracking-wider">{mode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-grow relative min-h-[48px] flex items-center">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={promptPlaceholder}
              className="w-full bg-transparent focus:outline-none resize-none text-base text-gray-100 placeholder-gray-600 py-3 pr-10"
              rows={1}
            />
            {prompt.trim() && (
              <button
                type="button"
                onClick={handleEnhance}
                disabled={isEnhancing}
                className={`absolute right-0 p-2 rounded-full transition-all ${isEnhancing ? 'animate-pulse text-indigo-400' : 'text-gray-500 hover:text-indigo-400 hover:bg-white/5'}`}
                title="Magic Enhance with Gemini"
              >
                <WandIcon className={`w-5 h-5 ${isEnhancing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          <button type="button" onClick={() => setIsSettingsOpen(!isSettingsOpen)} className={`p-3 rounded-full hover:bg-white/5 transition-colors ${isSettingsOpen ? 'text-indigo-400 bg-white/5' : 'text-gray-500'}`}>
            <SlidersHorizontalIcon className="w-5 h-5" />
          </button>
          
          <button type="submit" disabled={isSubmitDisabled} className="p-3.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] disabled:from-gray-700 disabled:to-gray-800 disabled:cursor-not-allowed disabled:shadow-none transition-all group">
            <ArrowRightIcon className="w-6 h-6 text-white group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 justify-center">
          <span className="text-[10px] text-gray-600 uppercase tracking-widest self-center mr-2">Try:</span>
          {EXAMPLES.map((ex, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => selectExample(ex)}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-[11px] text-gray-400 hover:text-gray-200 transition-all active:scale-95"
            >
              {ex.label}
            </button>
          ))}
        </div>

        <p className="text-[10px] text-gray-600 text-center mt-6 uppercase tracking-[0.2em] font-medium">
          Powered by Google Veo &bull; Paid API Required
        </p>
      </form>
    </div>
  );
};

export default PromptForm;
