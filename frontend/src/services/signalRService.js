import * as signalR from "@microsoft/signalr";

import { NOTIFICATION_HUB_URL as HUB_URL } from "../config";

let connection = null;

export const startSignalRConnection = async (token, onNotification) => {
  if (!token) {
    console.error("Không có JWT token để kết nối SignalR");
    return null;
  }

  if (connection) {
    if (connection.state === signalR.HubConnectionState.Connected) {
      return connection;
    }

    if (connection.state === signalR.HubConnectionState.Connecting) {
      return connection;
    }
  }

  connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL, {
      accessTokenFactory: () => token,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Information)
    .build();

  connection.on("ReceiveNotification", (notification) => {
    console.log("Nhận notification realtime:", notification);

    if (onNotification) {
      onNotification(notification);
    }
  });

  connection.onreconnecting((error) => {
    console.log("SignalR đang kết nối lại...", error);
  });

  connection.onreconnected((connectionId) => {
    console.log("SignalR đã kết nối lại:", connectionId);
  });

  connection.onclose((error) => {
    console.log("SignalR đã đóng kết nối:", error);
  });

  try {
    await connection.start();

    console.log("SignalR connected");

    return connection;
  } catch (error) {
    console.error("Không thể kết nối SignalR:", error);
    connection = null;
    return null;
  }
};

export const stopSignalRConnection = async () => {
  if (!connection) {
    return;
  }

  try {
    await connection.stop();
    console.log("SignalR disconnected");
  } catch (error) {
    console.error("Lỗi khi đóng SignalR:", error);
  }

  connection = null;
};

export const getSignalRConnection = () => {
  return connection;
};
