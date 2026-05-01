export const disableRowBasedOnHardwareImport = ({ last_install_session }) => {
  if(!last_install_session) return false; // Pass if we don't have any install data
  const importStatus = last_install_session.import?.status;
  const importOperation = last_install_session.import?.operation;
  // If we're removing a piece of hardware, block access UNLESS it's failed (so we can try to remove it again)
  if(importOperation === 'REMOVE') {
    return importStatus !== 'FAILED';
  }
  // In all other instances we want to block access if the installation is failed
  return importStatus === 'FAILED';
};
