export const getManagerModuleIds = (permissions) => [
  'overview',
  ...Object.entries(permissions)
    .filter(([, enabled]) => enabled)
    .map(([moduleId]) => moduleId),
];
