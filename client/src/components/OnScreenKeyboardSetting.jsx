import React, { useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { AdminRow } from './AdminRows.jsx';
import { KEYBOARD_MODES, readKeyboardMode, saveKeyboardMode } from '../utils/onScreenKeyboard.js';

// This browser's on-screen keyboard (utils/onScreenKeyboard.js). Applies at
// once, so the next text field shows the choice without a save.
export default function OnScreenKeyboardSetting() {
  const { t } = useTranslation(['admin']);
  const [mode, setMode] = useState(readKeyboardMode);
  const choose = (_, next) => {
    if (!next) return;
    saveKeyboardMode(next);
    setMode(next);
  };
  return (
    <AdminRow
      label={t('admin:onScreenKeyboard.label')}
      hint={t('admin:onScreenKeyboard.help')}
      fill
      control={(
        <ToggleButtonGroup
          exclusive
          size="small"
          value={mode}
          onChange={choose}
          aria-label={t('admin:onScreenKeyboard.label')}
          sx={{ '& .MuiToggleButton-root': { textTransform: 'none', px: 1.5, py: 0.5 } }}
        >
          {KEYBOARD_MODES.map((value) => (
            <ToggleButton key={value} value={value}>{t(`admin:onScreenKeyboard.${value}`)}</ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
    />
  );
}
