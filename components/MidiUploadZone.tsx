'use client';

import React, { useRef, useState } from 'react';
import { Midi } from '@tonejs/midi';
import { FileMusic, Upload } from 'lucide-react';

export interface MidiUploadZoneProps {
  onMidiParsed: (midi: Midi, fileName: string) => void;
  activeLabel?: string;
  disabled?: boolean;
  externalError?: string | null;
  onDraggingChange?: (dragging: boolean) => void;
}

export default function MidiUploadZone({
  onMidiParsed,
  activeLabel,
  disabled = false,
  externalError = null,
  onDraggingChange,
}: MidiUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedMeta, setParsedMeta] = useState<{
    fileName: string;
    tracks: number;
    notes: number;
    bpm: number;
  } | null>(null);

  const setDraggingState = (next: boolean) => {
    setIsDragging(next);
    onDraggingChange?.(next);
  };

  const processFile = async (file: File) => {
    if (disabled) return;
    if (!/\.(mid|midi)$/i.test(file.name)) {
      setParseError('Please choose a valid .mid or .midi file.');
      return;
    }

    setIsParsing(true);
    setParseError(null);

    try {
      const buffer = await file.arrayBuffer();
      const midi = new Midi(buffer);

      const playableTracks = midi.tracks.filter(
        (tr) => tr.notes && tr.notes.length > 0
      );
      const totalNotes = playableTracks.reduce(
        (sum, tr) => sum + tr.notes.length,
        0
      );

      if (playableTracks.length === 0 || totalNotes === 0) {
        setParseError('No playable MIDI notes were found inside this file.');
        return;
      }

      const bpm = Math.round(midi.header.tempos?.[0]?.bpm || 120);
      setParsedMeta({
        fileName: file.name,
        tracks: playableTracks.length,
        notes: totalNotes,
        bpm,
      });

      onMidiParsed(midi, file.name);
    } catch {
      setParseError(
        'Could not parse this MIDI file. Please verify it is a standard .mid or .midi file.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const displayedError = parseError || externalError;

  return (
    <div className="flex flex-col gap-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label="Upload MIDI file (.mid or .midi)"
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDraggingState(true);
        }}
        onDragLeave={() => setDraggingState(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDraggingState(false);
          if (disabled) return;
          const file = e.dataTransfer.files?.[0];
          if (file) void processFile(file);
        }}
        className={`border p-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66] ${
          disabled
            ? 'opacity-45 cursor-not-allowed border-[#eeeee2]/15 bg-[#0c0c0e]'
            : isDragging
              ? 'cursor-pointer border-[#00ff66] bg-[#00ff66]/10'
              : 'cursor-pointer border-[#eeeee2]/15 bg-[#0c0c0e] hover:border-[#00ff66]/60'
        }`}
      >
        <Upload className="w-4 h-4 mx-auto mb-1.5 text-[#eeeee2]/75" />
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#eeeee2]">
          {isParsing
            ? 'Parsing MIDI via @tonejs/midi...'
            : 'Drop .MID / .MIDI or Click to Browse'}
        </div>
        <div className="font-mono text-[11px] text-[#00ff66] mt-1 truncate px-2">
          {activeLabel || parsedMeta?.fileName || 'Accepts .mid & .midi'}
        </div>

        {parsedMeta && activeLabel === parsedMeta.fileName && (
          <div className="mt-2 pt-2 border-t border-[#eeeee2]/10 flex items-center justify-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[#eeeee2]/60 tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#00ff66]">
              <FileMusic className="w-3 h-3" />
              {parsedMeta.tracks} trk
            </span>
            <span>{parsedMeta.notes} notes</span>
            <span>{parsedMeta.bpm} BPM</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".mid,.midi,audio/midi,audio/x-midi"
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void processFile(file);
            e.target.value = '';
          }}
        />
      </div>

      {displayedError && (
        <p className="text-xs font-mono text-rose-400" role="alert">
          {displayedError}
        </p>
      )}
    </div>
  );
}
