import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { stashImportedJd } from '../utils';

/**
 * N12: đích của bookmarklet (route công khai). Cất JD trong phần # rồi chuyển sang Lịch sử so khớp, nơi hộp thoại
 * "So khớp mới" mở sẵn với JD đó; chưa đăng nhập thì ProtectedRoute đưa qua trang đăng nhập rồi quay lại.
 */
export const ImportJdPage: React.FC = () => {
  // Cất ngay trong lần render đầu (trước khi Navigate đổi URL và mất phần #)
  useState(() => stashImportedJd(window.location.hash));
  return <Navigate to="/history" replace />;
};

export default ImportJdPage;
