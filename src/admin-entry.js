import React from 'react';
import ReactDOM from 'react-dom';
import AdminControlPanel from './components/admin/AdminControlPanel';

// Ensure React is available globally
window.React = React;
window.ReactDOM = ReactDOM;

// Export the admin component
window.AdminControlPanel = AdminControlPanel;
