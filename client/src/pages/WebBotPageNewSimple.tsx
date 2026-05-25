import React from 'react';

export default function WebBotPageNewSimple() {
  return (
    <div className="h-screen flex bg-gray-50">
      <div className="flex-1 flex flex-col">
        <div className="flex-shrink-0 bg-white border-b px-4 py-3">
          <h1 className="text-lg font-semibold">Relai AI Assistant</h1>
        </div>
        <div className="flex-1 p-4">
          <div className="text-center">
            <p>Hello! I'm your Relai AI assistant.</p>
            <p>This is a simplified test version.</p>
          </div>
        </div>
      </div>
    </div>
  );
}