export const TOAST_MESSAGES = {
  LOGIN_SUCCESS: 'Logged in successfully',
  LOGOUT_SUCCESS: 'Logged out successfully',
  REGISTER_SUCCESS: 'Account registered successfully',
  SESSION_EXPIRED: 'Session expired, please log in again',
  UPLOAD_SUCCESS: 'Resume uploaded successfully',
  MATCH_SUCCESS: 'Analysis and matching completed',
  DELETE_SUCCESS: 'Deleted successfully',
  ACTION_FAILED: 'Action failed, please try again',
} as const;

export const VALIDATION_MESSAGES = {
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Invalid email address',
  PASSWORD_REQUIRED: 'Password is required',
  PASSWORD_MIN: 'Password must be at least 6 characters',
  FULL_NAME_REQUIRED: 'Full name is required',
  ROLE_REQUIRED: 'Role selection is required',
  RESUME_FILE_REQUIRED: 'Please select a resume file (PDF or DOCX)',
  JD_TEXT_REQUIRED: 'Job description text cannot be empty',
} as const;
