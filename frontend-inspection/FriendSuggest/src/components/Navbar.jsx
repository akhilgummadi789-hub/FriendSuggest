import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  BarChart3
} from "lucide-react";

function Navbar({ activePage, setActivePage }) {

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Recommendations", icon: Users },
    { name: "Split & Connect", icon: ShoppingCart },
    { name: "Benchmark", icon: BarChart3 }
  ];

  return (
    <div className="sidebar">
      <h2 className="logo">FriendSuggest</h2>

      <p className="menu-title">MENU</p>

      {menuItems.map((item) => {
        const Icon = item.icon;

        return (
          <button
            key={item.name}
            className={
              activePage === item.name
                ? "nav-item active"
                : "nav-item"
            }
            onClick={() => setActivePage(item.name)}
          >
            <Icon size={20} />
            <span>{item.name}</span>
          </button>
        );
      })}

      <div className="sidebar-footer">
        Campus Commerce Platform
      </div>
    </div>
  );
}

export default Navbar;
