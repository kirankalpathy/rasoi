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
      content: 'Are you sure you do not want to save the changes?',
      okText: 'Yes',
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
}
