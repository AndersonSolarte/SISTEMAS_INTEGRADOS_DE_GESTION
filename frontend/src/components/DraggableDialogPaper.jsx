import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Paper from '@mui/material/Paper';

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="menuitem"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[contenteditable="true"]',
  '.MuiButtonBase-root',
  '.MuiIconButton-root',
  '.MuiInputBase-root',
  '.MuiSelect-select',
  '[data-no-drag="true"]'
].join(', ');

const HEADER_FALLBACK_HEIGHT = 64;

function canStartDragFromTarget(paperEl, target, clientY) {
  if (!paperEl || !target) return false;
  const targetEl = target instanceof Element ? target : target.parentElement;
  if (!targetEl || !paperEl.contains(targetEl)) return false;

  const interactiveEl = targetEl.closest(INTERACTIVE_SELECTOR);
  if (interactiveEl && paperEl.contains(interactiveEl)) {
    return false;
  }

  const explicitHandle = paperEl.querySelector('.MuiDialogTitle-root, [data-drag-handle="true"]');
  if (explicitHandle && paperEl.contains(explicitHandle)) {
    const matchedHandle = targetEl.closest('.MuiDialogTitle-root, [data-drag-handle="true"]');
    return Boolean(matchedHandle && paperEl.contains(matchedHandle));
  }

  const rect = paperEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return false;
  }
  const relativeY = clientY - rect.top;
  return relativeY >= 0 && relativeY <= HEADER_FALLBACK_HEIGHT;
}

function clampOffset(nextX, nextY, baseRect) {
  const viewportW = typeof window !== 'undefined' ? (window.innerWidth || 0) : 0;
  const viewportH = typeof window !== 'undefined' ? (window.innerHeight || 0) : 0;

  if (viewportW <= 0 || viewportH <= 0 || (baseRect.width === 0 && baseRect.height === 0)) {
    return { x: Math.round(nextX), y: Math.round(nextY) };
  }

  const minVisibleX = Math.min(120, Math.max(64, baseRect.width * 0.35));
  const minVisibleY = Math.min(56, Math.max(36, baseRect.height));

  const minX = Math.min(0, minVisibleX - (baseRect.left + baseRect.width));
  const maxX = Math.max(0, (viewportW - minVisibleX) - baseRect.left);
  const minY = Math.min(0, 8 - baseRect.top);
  const maxY = Math.max(0, (viewportH - minVisibleY) - baseRect.top);

  return {
    x: Math.round(Math.min(maxX, Math.max(minX, nextX))),
    y: Math.round(Math.min(maxY, Math.max(minY, nextY)))
  };
}

function applyTransformToDom(node, x, y, baseTransform) {
  if (!node) return;
  if (x === 0 && y === 0) {
    node.style.transform = baseTransform || '';
    return;
  }
  const translation = `translate3d(${x}px, ${y}px, 0)`;
  node.style.transform = baseTransform ? `${baseTransform} ${translation}` : translation;
}

/**
 * Paper wrapper para MUI Dialog que habilita desplazamiento libre con mouse o táctil
 * desde el encabezado de cualquier ventana emergente, respetando botones, inputs y fullScreen.
 */
const DraggableDialogPaper = React.forwardRef(function DraggableDialogPaper(props, forwardedRef) {
  const {
    className,
    style,
    onMouseDown,
    onTouchStart,
    onDoubleClick,
    ownerState: _ownerState,
    ...rest
  } = props;

  const isFullScreen = useMemo(() => {
    if (typeof className !== 'string') return false;
    return className.split(/\s+/).includes('MuiDialog-paperFullScreen');
  }, [className]);

  const dragDisabled = isFullScreen || rest['data-disable-drag'] === 'true' || rest['data-disable-drag'] === true;

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isSnappingBack, setIsSnappingBack] = useState(false);

  const paperRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const dragSessionRef = useRef(null);
  const snapTimeoutRef = useRef(null);
  const styleRef = useRef(style);
  styleRef.current = style;

  const setMergedRef = useCallback((node) => {
    paperRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef && typeof forwardedRef === 'object') {
      forwardedRef.current = node;
    }
  }, [forwardedRef]);

  const stopActiveDrag = useCallback((commitState = true) => {
    const session = dragSessionRef.current;
    if (!session) return;
    dragSessionRef.current = null;
    session.cleanupListeners();

    if (typeof document !== 'undefined' && document.body) {
      document.body.style.userSelect = session.prevUserSelect;
      document.body.style.cursor = session.prevCursor;
    }

    const node = paperRef.current;
    if (node) {
      delete node.dataset.dialogDragging;
      node.style.willChange = '';
    }

    if (commitState) {
      const finalOffset = offsetRef.current;
      if (finalOffset.x !== session.startOffset.x || finalOffset.y !== session.startOffset.y) {
        setOffset({ x: finalOffset.x, y: finalOffset.y });
      }
    }
  }, []);

  const beginDrag = useCallback((clientX, clientY, isTouch) => {
    const node = paperRef.current;
    if (!node) return;

    stopActiveDrag(false);

    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
      snapTimeoutRef.current = null;
      setIsSnappingBack(false);
    }

    const startOffset = { ...offsetRef.current };
    const rect = node.getBoundingClientRect();
    const baseRect = {
      left: rect.left - startOffset.x,
      top: rect.top - startOffset.y,
      width: rect.width,
      height: rect.height
    };
    const baseTransform = styleRef.current?.transform || '';

    const prevUserSelect = typeof document !== 'undefined' && document.body ? document.body.style.userSelect : '';
    const prevCursor = typeof document !== 'undefined' && document.body ? document.body.style.cursor : '';

    if (typeof document !== 'undefined' && document.body) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
    }

    node.dataset.dialogDragging = 'true';
    node.style.willChange = 'transform';

    const updatePosition = (moveClientX, moveClientY) => {
      const dx = moveClientX - clientX;
      const dy = moveClientY - clientY;
      const clamped = clampOffset(startOffset.x + dx, startOffset.y + dy, baseRect);
      offsetRef.current = clamped;
      applyTransformToDom(paperRef.current, clamped.x, clamped.y, baseTransform);
    };

    const handleMouseMove = (moveEvent) => {
      updatePosition(moveEvent.clientX, moveEvent.clientY);
    };

    const handleTouchMove = (moveEvent) => {
      if (moveEvent.touches.length !== 1) return;
      if (moveEvent.cancelable) {
        moveEvent.preventDefault();
      }
      const touch = moveEvent.touches[0];
      updatePosition(touch.clientX, touch.clientY);
    };

    const handleEnd = () => {
      stopActiveDrag(true);
    };

    if (isTouch) {
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
      window.addEventListener('touchcancel', handleEnd);
    } else {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleEnd);
    }
    window.addEventListener('blur', handleEnd);

    dragSessionRef.current = {
      startOffset,
      prevUserSelect,
      prevCursor,
      cleanupListeners: () => {
        if (isTouch) {
          window.removeEventListener('touchmove', handleTouchMove, { passive: false });
          window.removeEventListener('touchend', handleEnd);
          window.removeEventListener('touchcancel', handleEnd);
        } else {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleEnd);
        }
        window.removeEventListener('blur', handleEnd);
      }
    };
  }, [stopActiveDrag]);

  const handleMouseDown = useCallback((event) => {
    onMouseDown?.(event);
    if (dragDisabled || event.button !== 0 || event.defaultPrevented) return;
    if (!canStartDragFromTarget(paperRef.current, event.target, event.clientY)) return;
    event.preventDefault();
    beginDrag(event.clientX, event.clientY, false);
  }, [onMouseDown, dragDisabled, beginDrag]);

  const handleTouchStart = useCallback((event) => {
    onTouchStart?.(event);
    if (dragDisabled || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!canStartDragFromTarget(paperRef.current, event.target, touch.clientY)) return;
    beginDrag(touch.clientX, touch.clientY, true);
  }, [onTouchStart, dragDisabled, beginDrag]);

  const handleDoubleClick = useCallback((event) => {
    onDoubleClick?.(event);
    if (dragDisabled) return;
    if (offsetRef.current.x === 0 && offsetRef.current.y === 0) return;
    if (!canStartDragFromTarget(paperRef.current, event.target, event.clientY)) return;

    stopActiveDrag(false);
    offsetRef.current = { x: 0, y: 0 };
    applyTransformToDom(paperRef.current, 0, 0, styleRef.current?.transform || '');
    setIsSnappingBack(true);
    setOffset({ x: 0, y: 0 });

    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
    }
    snapTimeoutRef.current = window.setTimeout(() => {
      snapTimeoutRef.current = null;
      setIsSnappingBack(false);
    }, 200);
  }, [onDoubleClick, dragDisabled, stopActiveDrag]);

  useEffect(() => {
    if (!dragDisabled) return;
    stopActiveDrag(false);
    if (offsetRef.current.x !== 0 || offsetRef.current.y !== 0) {
      offsetRef.current = { x: 0, y: 0 };
      applyTransformToDom(paperRef.current, 0, 0, styleRef.current?.transform || '');
      setOffset({ x: 0, y: 0 });
    }
  }, [dragDisabled, stopActiveDrag]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleResize = () => {
      if (dragDisabled) return;
      const current = offsetRef.current;
      if (current.x === 0 && current.y === 0) return;
      const node = paperRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const baseRect = {
        left: rect.left - current.x,
        top: rect.top - current.y,
        width: rect.width,
        height: rect.height
      };
      const clamped = clampOffset(current.x, current.y, baseRect);
      if (clamped.x !== current.x || clamped.y !== current.y) {
        offsetRef.current = clamped;
        applyTransformToDom(node, clamped.x, clamped.y, styleRef.current?.transform || '');
        setOffset(clamped);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [dragDisabled]);

  useEffect(() => () => {
    stopActiveDrag(false);
    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
      snapTimeoutRef.current = null;
    }
  }, [stopActiveDrag]);

  const mergedStyle = useMemo(() => {
    const hasOffset = !dragDisabled && (offset.x !== 0 || offset.y !== 0);
    if (!hasOffset && !isSnappingBack) {
      return style;
    }

    const nextStyle = style ? { ...style } : {};
    if (hasOffset) {
      const translation = `translate3d(${offset.x}px, ${offset.y}px, 0)`;
      nextStyle.transform = style?.transform ? `${style.transform} ${translation}` : translation;
    }
    if (isSnappingBack) {
      const snapTransition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
      nextStyle.transition = style?.transition ? `${style.transition}, ${snapTransition}` : snapTransition;
    }
    return nextStyle;
  }, [style, dragDisabled, offset.x, offset.y, isSnappingBack]);

  return (
    <Paper
      ref={setMergedRef}
      className={className}
      style={mergedStyle}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onDoubleClick={handleDoubleClick}
      {...rest}
    />
  );
});

export default DraggableDialogPaper;
