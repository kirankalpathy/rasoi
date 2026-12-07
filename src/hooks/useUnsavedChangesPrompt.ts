import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { App } from 'antd';

export function useUnsavedChangesPrompt(when: boolean) {
  const { modal } = App.useApp();
  const blocker = useBlocker(when);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    modal.confirm({
      title: 'Unsaved changes',
      content: 'You have unsaved changes. Do you still want to proceed?',
      okText: 'Proceed',
      cancelText: 'Cancel',
      centered: true,
      onOk: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    });
  }, [blocker, modal]);

  useEffect(() => {
    if (!when) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [when]);

  useEffect(() => {
    if (!when) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName?.toLowerCase();
      const editable = tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
      if (editable) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [when]);
}
