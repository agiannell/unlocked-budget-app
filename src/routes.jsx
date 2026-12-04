import { Routes, Route } from 'react-router';
import Landing from './Components/Landing/Landing';
import SignIn from './Components/SignIn/SignIn';
import Dash from './Components/Dash/Dash';
import Profile from './Components/Profile/Profile';
import Welcome from './Components/Welcome/Welcome';

export default (
    <Routes>
        <Route path='/' element={ <Landing /> } />
        <Route path='/signin' element={ <SignIn /> } />
        <Route path='/dash' element={ <Dash /> } />
        <Route path='/profile' element={ <Profile /> } />
        <Route path='/welcome/*' element={ <Welcome /> } />
    </Routes>
)
