import { useState, useEffect } from 'react';
import api from '../utils/api';

/**
 * Generic data fetching hook
 * Usage: const { data, loading, error, refetch } = useFetch('/events')
 */
export const useFetch = (url, params = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = () => {
    setLoading(true);
    api.get(url, { params })
      .then(r => setData(r.data))
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [url]); // eslint-disable-line

  return { data, loading, error, refetch: fetchData };
};

/**
 * Form state + submission hook
 * Usage: const { form, setField, handleSubmit, loading, error } = useForm(initialState, submitFn)
 */
export const useForm = (initialState, submitFn) => {
  const [form, setForm] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const setField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      await submitFn(form);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return { form, setForm, setField, handleSubmit, loading, error, success };
};

/**
 * Notifications hook
 */
export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    api.get('/notifications').then(r => setNotifications(r.data)).catch(() => {});
  }, []);

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const addNotification = (notif) => setNotifications(prev => [notif, ...prev]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return { notifications, unreadCount, markAllRead, markRead, addNotification };
};

/**
 * Debounce hook — for search inputs
 * Usage: const debouncedSearch = useDebounce(searchTerm, 400)
 */
export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

/**
 * Local storage hook
 * Usage: const [value, setValue] = useLocalStorage('key', defaultValue)
 */
export const useLocalStorage = (key, defaultValue) => {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  const setStored = (val) => {
    setValue(val);
    localStorage.setItem(key, JSON.stringify(val));
  };

  return [value, setStored];
};
