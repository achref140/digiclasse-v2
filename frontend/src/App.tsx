import { Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireRole, RootRedirect } from './components/guards';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ParentHome from './pages/ParentHome';
import Register from './pages/Register';
import StudentHome from './pages/StudentHome';
import StudentCourse from './pages/StudentCourse';
import StudentLive from './pages/StudentLive';
import TeacherClass from './pages/TeacherClass';
import TeacherLive from './pages/TeacherLive';
import TeacherLiveSession from './pages/TeacherLiveSession';
import TeacherCourse from './pages/TeacherCourse';
import TeacherCourses from './pages/TeacherCourses';
import TeacherHome from './pages/TeacherHome';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<RequireRole role="TEACHER" />}>
        <Route path="/teacher" element={<TeacherHome />} />
        <Route path="/teacher/classes/:id" element={<TeacherClass />} />
        <Route path="/teacher/courses" element={<TeacherCourses />} />
        <Route path="/teacher/live" element={<TeacherLive />} />
        <Route path="/teacher/live/:id" element={<TeacherLiveSession />} />
        <Route path="/teacher/courses/:id" element={<TeacherCourse />} />
      </Route>
      <Route element={<RequireRole role="STUDENT" />}>
        <Route path="/student" element={<StudentHome />} />
        <Route path="/student/courses/:id" element={<StudentCourse />} />
        <Route path="/student/live/:id" element={<StudentLive />} />
      </Route>
      <Route element={<RequireRole role="PARENT" />}>
        <Route path="/parent" element={<ParentHome />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
