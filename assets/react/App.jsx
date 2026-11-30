import React, { useState, useEffect, createContext } from 'react';
import RoutesWrapper from './route/RoutesWrapper.jsx';
import { useLocation } from 'react-router-dom';
import Loader from './components/Loader/Loader.jsx';
import { ToastContainer, toast } from 'react-toastify';
import useUserStore, { getUser } from './stores/userStore.js';
import MessageModal from './components/MessageModal/MessageModal.jsx';
import * as translations from './stores/translations.json';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { logout } from './services/util.js';

export const MessageModalContext = createContext();

function App() {
  const reactLocation = useLocation();
  const [canQuery, setCanQuery] = useState(false);
  const { fetch: originalFetch } = window;
  const [loader, setLoader] = useState(false);
  const { user } = useUserStore();
  const [modalConfig, setModalConfig] = useState({ type: null, message: null });

  useEffect(() => {
    if (reactLocation.pathname.includes('/zdrive')) return;

    window.fetch = async (...args) => {
      const [url, options = {}] = args;
      if (!url.includes('api/sse')) setLoader(true);

      if (options.method?.toLowerCase() === 'patch') {
        options.headers['Content-Type'] = 'application/merge-patch+json';
      }

      let response;

      try {
        response = await originalFetch.apply(this, [url, options]);
        const clonedResponse = response.clone();

        if (clonedResponse.ok === false) {
          let msg = '';
          const jsonResponse = await clonedResponse.json();
          if (jsonResponse.message) msg += translations[jsonResponse.message] ?? jsonResponse.message + ' ';
          if (jsonResponse.violations) {
            for (const entry of jsonResponse.violations) {
              msg += `${entry['propertyPath']} : ${translations[entry['message']] ?? entry['message']} `;
            }
          }
          if (jsonResponse['hydra:description']) {
            msg += translations[jsonResponse['hydra:description']] ?? jsonResponse['hydra:description'] + ' ';
          }

          toast.error(msg, {
            autoClose: 5000,
            theme: 'light',
          });

          if (clonedResponse.status === 401 && window.location.pathname !== '/') {
            logout();
          }
        }
      } catch (e) {
        toast.error('Erreur', {
          autoClose: 1000,
          theme: 'light',
        });
      } finally {
        setLoader(false);
      }

      return response;
    };
    setCanQuery(true);

    if (user === null && localStorage.getItem('token') !== null) {
      getUser();
    }
  }, []);

  return (
    <>
      <MessageModalContext.Provider value={{ setModalConfig, toast }}>
        <GoogleOAuthProvider clientId={process.env.GOOGLE_CLIENT_ID_FRONT}>
          <RoutesWrapper canQuery={canQuery} />
        </GoogleOAuthProvider>
        {loader && <Loader />}

        <ToastContainer
          position="top-right"
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick={false}
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />

        <MessageModal type={modalConfig.type} message={modalConfig.message} setModalConfig={setModalConfig} />
      </MessageModalContext.Provider>
    </>
  );
}
export default App;
