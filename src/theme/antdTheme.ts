import { theme } from 'antd';
import type { ThemeConfig } from 'antd';
import type { FontSize, Theme } from '../types';
import { alpha, palette } from './palette';

const FONT_SANS = '"Inter Variable", Inter, system-ui, sans-serif';
const FONT_MONO = FONT_SANS;

const FONT_SIZE_VALUES: Record<FontSize, number> = {
  small: 14,
  medium: 15,
  large: 16,
};

export function createRasoiTheme(mode: Theme, fontSize: FontSize = 'medium', boldText = true): ThemeConfig {
  const isDark = mode === 'dark';
  const semantic = isDark ? palette.semanticDark : palette.semanticLight;
  const primary = isDark ? palette.primaryDark : palette.primary;
  const primaryHover = isDark ? palette.primaryDarkHover : palette.primaryHover;
  const primaryActive = isDark ? palette.primaryDarkActive : palette.primaryActive;
  const onPrimary = isDark ? palette.onPrimaryDark : palette.onPrimary;
  const baseFontSize = FONT_SIZE_VALUES[fontSize] ?? 15;
  const strongWeight = boldText ? 700 : 600;
  const buttonWeight = boldText ? 600 : 500;
  const linkColor = isDark ? '#F49A30' : '#54290C';
  const linkHover = isDark ? '#F9BC47' : '#8A4415';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: primary,
      colorTextLightSolid: onPrimary,
      colorInfo: semantic.info,
      colorSuccess: semantic.success,
      colorWarning: semantic.warning,
      colorError: semantic.error,
      colorLink: linkColor,
      colorLinkHover: linkHover,
      colorLinkActive: primaryActive,
      colorBgBase: isDark ? palette.night : palette.paper,
      colorBgContainer: isDark ? palette.darkSurface : palette.paper,
      colorBgElevated: isDark ? palette.darkElevated : palette.paper,
      colorBgLayout: isDark ? palette.night : palette.shell,
      colorBorder: isDark ? '#352A24' : '#E5D8C8',
      colorBorderSecondary: isDark ? '#29201B' : '#F1E8DC',
      colorText: isDark ? palette.darkText : palette.ink,
      colorTextSecondary: isDark ? '#C7B4A3' : '#6B4834',
      colorTextTertiary: isDark ? alpha(palette.darkText, 0.45) : alpha(palette.ink, 0.62),
      colorTextQuaternary: isDark ? alpha(palette.darkText, 0.25) : alpha(palette.ink, 0.50),
      colorTextPlaceholder: isDark ? alpha(palette.darkText, 0.45) : alpha(palette.ink, 0.62),
      colorTextDescription: isDark ? alpha(palette.darkText, 0.55) : alpha(palette.ink, 0.64),
      colorFillAlter: isDark ? alpha(palette.paper, 0.035) : alpha(palette.ink, 0.03),
      colorFillSecondary: isDark ? alpha(palette.paper, 0.06) : alpha(palette.ink, 0.05),
      fontFamily: FONT_SANS,
      fontFamilyCode: FONT_MONO,
      fontWeightStrong: strongWeight,
      fontSize: baseFontSize,
      borderRadius: 10,
      borderRadiusLG: 14,
      borderRadiusSM: 7,
      controlHeight: 38,
      controlHeightSM: 30,
      lineWidth: 1,
      wireframe: false,
      boxShadow: `0 12px 32px -20px ${alpha(palette.ink, 0.24)}`,
      boxShadowSecondary: `0 24px 56px -28px ${alpha(palette.ink, 0.38)}`,
    },
    components: {
      Button: {
        fontWeight: buttonWeight,
        defaultShadow: 'none',
        primaryShadow: 'none',
        dangerShadow: 'none',
        paddingInline: 14,
        colorPrimary: primary,
        colorPrimaryHover: primaryHover,
        colorPrimaryActive: primaryActive,
        primaryColor: onPrimary,
      },
      Input: {
        activeShadow: `0 0 0 3px ${alpha(primary, 0.18)}`,
        paddingBlock: 6,
      },
      InputNumber: {
        activeShadow: `0 0 0 3px ${alpha(primary, 0.18)}`,
      },
      Select: {
        optionSelectedBg: isDark ? palette.darkTableHover : palette.lightTableHover,
      },
      DatePicker: {
        activeShadow: `0 0 0 3px ${alpha(primary, 0.18)}`,
      },
      Table: {
        headerBg: isDark ? palette.darkTableHeader : palette.lightTableHeader,
        headerColor: isDark ? alpha(palette.darkText, 0.58) : alpha(palette.ink, 0.68),
        headerSplitColor: 'transparent',
        rowHoverBg: isDark ? alpha(primary, 0.10) : alpha(primary, 0.05),
        borderColor: isDark ? alpha(palette.paper, 0.08) : alpha(palette.ink, 0.07),
        cellPaddingBlock: 12,
        cellPaddingInline: 14,
        footerBg: isDark ? palette.darkTableHeader : palette.lightTableHeader,
      },
      Menu: {
        itemSelectedBg: isDark ? '#2B2019' : '#F4EAE0',
        itemSelectedColor: isDark ? '#F49A30' : '#54290C',
      },
      Tabs: {
        itemSelectedColor: isDark ? '#F49A30' : '#54290C',
        inkBarColor: isDark ? '#D9823B' : '#54290C',
      },
      Tag: {
        defaultBg: isDark ? '#2B2019' : '#F4EAE0',
        defaultColor: isDark ? '#F49A30' : '#54290C',
      },
      Message: {
        contentBg: isDark ? palette.darkElevated : palette.paper,
        colorText: isDark ? palette.darkText : palette.ink,
      },
      Modal: {
        contentBg: isDark ? palette.darkSurface : palette.paper,
        headerBg: isDark ? palette.darkSurface : palette.paper,
        titleFontSize: 16,
      },
      Dropdown: {
        paddingBlock: 6,
      },
      Tooltip: {
        colorBgSpotlight: isDark ? palette.darkElevated : palette.ink,
        colorTextLightSolid: isDark ? palette.darkText : palette.paper,
        fontSize: Math.max(12, baseFontSize - 2),
      },
      Form: {
        itemMarginBottom: 16,
        verticalLabelPadding: '0 0 6px',
      },
      Alert: {
        withDescriptionPadding: '12px 14px',
      },
      Progress: {
        defaultColor: primary,
      },
      Segmented: {
        trackBg: isDark ? alpha(palette.paper, 0.06) : alpha(palette.ink, 0.05),
        itemSelectedBg: isDark ? palette.darkElevated : palette.paper,
        itemHoverBg: 'transparent',
        itemActiveBg: 'transparent',
        itemSelectedColor: isDark ? palette.darkText : palette.ink,
        itemColor: isDark ? alpha(palette.darkText, 0.65) : alpha(palette.ink, 0.72),
        trackPadding: 3,
      },
    },
  };
}
