import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff } from 'lucide-react';

export default function CameraProctor({ inline = false }) {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activeStream = null;
    const initStream = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240 },
          audio: true
        });
        activeStream = mediaStream;
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setError(false);
      } catch (err) {
        console.error("Proctor stream access failed:", err);
        setError(true);
      }
    };

    initStream();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const containerStyle = inline ? {
    position: 'relative',
    width: '100%',
    height: '180px',
    backgroundColor: '#0f172a',
    borderRadius: '12px',
    border: '2px solid rgba(255, 107, 0, 0.4)',
    overflow: 'hidden',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  } : {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    width: '180px',
    height: '135px',
    backgroundColor: '#0f172a',
    borderRadius: '12px',
    border: '2px solid rgba(255, 107, 0, 0.6)',
    overflow: 'hidden',
    boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  };

  return (
    <div style={containerStyle} className="proctor-widget">
      {error ? (
        <div style={{
          textAlign: 'center',
          color: '#ef4444',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px'
        }}>
          <VideoOff size={32} />
          <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase' }}>
            Proctoring Offline
          </span>
          <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
            Camera/Mic permissions required
          </span>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
          {/* Overlay Status Bar */}
          <div style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            padding: '4px 8px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            pointerEvents: 'none',
            border: '1px solid rgba(255,255,255,0.08)'
          }}>
            <span style={{
              width: '6px',
              height: '6px',
              backgroundColor: '#ef4444',
              borderRadius: '50%',
              display: 'inline-block',
              animation: 'blink 1.2s infinite'
            }} />
            <span style={{
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Rec • Proctor
            </span>
          </div>

          <style dangerouslySetInnerHTML={{__html: `
            @keyframes blink {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.2; }
            }
          `}} />
        </>
      )}
    </div>
  );
}
