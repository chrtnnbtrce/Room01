var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorPages();

var app = builder.Build();

var isRender = builder.Configuration.GetValue<bool>("RenderHosting");

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");

    if (!isRender)
    {
        app.UseHsts();
    }
}

if (!isRender)
{
    app.UseHttpsRedirection();
}

app.UseRouting();

app.UseAuthorization();

app.MapStaticAssets();

app.MapRazorPages()
   .WithStaticAssets();

app.Run();