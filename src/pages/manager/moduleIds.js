export const getManagerModuleIds = (permissions) => {
  if (Array.isArray(permissions)) return ['overview', ...permissions];
  return [
    'overview',
    ...Object.entries(permissions || {})
      .filter(([, enabled]) => enabled)
      .map(([moduleId]) => moduleId),
  ];
};
