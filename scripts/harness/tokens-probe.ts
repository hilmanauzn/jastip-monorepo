import tokens, {
  colors,
  borderRadius,
  spacing,
  shadows,
  transitions,
  typography,
  breakpoints,
  touchTargets,
  semanticColors,
  componentDefaults,
} from '../../packages/ui/src/design-system/tokens';

process.stdout.write(
  JSON.stringify({
    tokens,
    colors,
    borderRadius,
    spacing,
    shadows,
    transitions,
    typography,
    breakpoints,
    touchTargets,
    semanticColors,
    componentDefaults,
  })
);
